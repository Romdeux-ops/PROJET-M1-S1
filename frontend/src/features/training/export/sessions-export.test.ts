import { buildSessionsCsv } from './sessions-csv'
import { buildSessionsPdf } from './sessions-pdf'
import type { TrainingSession } from '../schemas'

const session: TrainingSession = {
  id: 's1',
  title: 'Push day',
  performedAt: '2026-11-20T18:00:00Z',
  durationMinutes: 60,
  notes: 'Bonne séance; épaule "ok"',
  sets: [
    {
      id: 'a',
      exerciseId: 'e1',
      exerciseName: 'Développé couché',
      position: 1,
      setNumber: 1,
      reps: 8,
      weightKg: 82.5,
      rpe: 8,
      restSeconds: 90,
      volume: 660,
      isPersonalRecord: true,
    },
  ],
  totalVolume: 660,
}

describe('buildSessionsCsv', () => {
  it('écrit une ligne par série, en format français', () => {
    const lines = buildSessionsCsv([session]).replace('﻿', '').trim().split('\r\n')

    expect(lines).toHaveLength(2)
    expect(lines[0]).toContain('Date;Séance')
    expect(lines[1]).toBe(
      '2026-11-20;Push day;60;Développé couché;1;8;82,5;8;90;660;oui;"Bonne séance; épaule ""ok"""',
    )
  })

  it('garde une ligne pour une séance sans série', () => {
    const csv = buildSessionsCsv([{ ...session, sets: [], notes: null }])

    expect(csv.trim().split('\r\n')).toHaveLength(2)
  })

  it('neutralise les formules injectées dans un titre ou une note', () => {
    const csv = buildSessionsCsv([{ ...session, title: '=HYPERLINK("http://x")', notes: '+1' }])

    expect(csv).toContain("'=HYPERLINK")
    expect(csv).toContain("'+1")
    expect(csv).not.toMatch(/;=HYPERLINK/)
  })

  it('commence par un BOM UTF-8 pour conserver les accents', () => {
    expect(buildSessionsCsv([]).startsWith('﻿')).toBe(true)
  })
})

describe('buildSessionsPdf', () => {
  it('produit un vrai fichier PDF', async () => {
    const blob = await buildSessionsPdf([session, { ...session, id: 's2', sets: [] }], 'Test User')
    const header = new TextDecoder().decode(await blob.slice(0, 5).arrayBuffer())

    expect(header).toBe('%PDF-')
    expect(blob.size).toBeGreaterThan(1000)
  })

  it('gère un carnet vide', async () => {
    const blob = await buildSessionsPdf([], 'Test User')

    expect(blob.size).toBeGreaterThan(500)
  })

  it('reste lisible quand un nom contient un symbole que la police PDF ne dessine pas', async () => {
    const blob = await buildSessionsPdf(
      [
        {
          ...session,
          title: 'Séance ★ du matin 🏃',
          sets: [{ ...session.sets[0]!, exerciseName: 'Squat ★', isPersonalRecord: true }],
        },
      ],
      'Test User',
    )
    // Un caractere non supporte ferait ecrire toute la chaine en UTF-16 (octets nuls entre les lettres).
    const raw = new TextDecoder('latin1').decode(await blob.arrayBuffer())

    expect(raw).toContain('Squat * \\(record\\)')
    expect(raw).not.toContain('\u0000S\u0000q')
  })
})
