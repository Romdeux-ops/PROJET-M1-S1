import type { TrainingSession } from '../schemas'

const HEADER = [
  'Date',
  'Séance',
  'Durée (min)',
  'Exercice',
  'Série',
  'Répétitions',
  'Charge (kg)',
  'RPE',
  'Repos (s)',
  'Volume (kg)',
  'Record',
  'Notes',
]

/**
 * Une cellule qui commence par = + - @ serait interprétée comme une formule par Excel : on la
 * neutralise (injection CSV) avant de protéger les séparateurs et les guillemets.
 */
function cell(value: string | number | null | undefined) {
  if (value === null || value === undefined) return ''
  // Virgule décimale : Excel en français lirait « 82.5 » comme du texte, voire comme une date.
  if (typeof value === 'number') return String(value).replace('.', ',')
  // Texte saisi par l'utilisateur : neutralisé s'il pourrait être pris pour une formule.
  const text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return /[";\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

/** Jour de la séance à l'heure locale : une séance à 23 h 30 ne doit pas tomber au lendemain (UTC). */
function dateOf(session: TrainingSession) {
  const date = new Date(session.performedAt)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/**
 * Carnet en CSV, une ligne par série (une ligne par séance sans série). Format « français » :
 * séparateur `;` et virgule décimale, pour une ouverture directe dans Excel ; le BOM UTF-8 évite que
 * les accents soient abîmés.
 */
export function buildSessionsCsv(sessions: TrainingSession[]) {
  const rows: (string | number | null | undefined)[][] = [HEADER]
  for (const session of sessions) {
    const base = [dateOf(session), session.title, session.durationMinutes]
    if (session.sets.length === 0) {
      // Une valeur vide par colonne de série (Exercice a Record) : 8, puis les notes en 12e colonne.
      rows.push([...base, '', '', '', '', '', '', '', '', session.notes])
      continue
    }
    for (const set of session.sets) {
      rows.push([
        ...base,
        set.exerciseName,
        set.setNumber,
        set.reps,
        set.weightKg,
        set.rpe,
        set.restSeconds,
        set.volume,
        set.isPersonalRecord ? 'oui' : '',
        session.notes,
      ])
    }
  }
  return `﻿${rows.map((row) => row.map(cell).join(';')).join('\r\n')}\r\n`
}
