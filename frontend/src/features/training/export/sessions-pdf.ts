import { pdfSafe, placeOnPage } from '@/lib/pdf'

import type { TrainingSession } from '../schemas'

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function formatKg(value: number) {
  return `${Math.round(value * 100) / 100} kg`
}

/**
 * Carnet en PDF : un titre, un résumé, puis un tableau par séance. La bibliothèque est chargée à la
 * demande pour ne pas alourdir le premier affichage de l'application.
 */
export async function buildSessionsPdf(sessions: TrainingSession[], owner: string) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ])
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const margin = 40

  doc.setFontSize(20)
  doc.text(pdfSafe('Carnet d’entraînement FitCoach'), margin, 56)
  doc.setFontSize(10)
  doc.setTextColor(110)
  const totalVolume = sessions.reduce((sum, s) => sum + s.totalVolume, 0)
  doc.text(
    pdfSafe(
      `${owner} · ${sessions.length} séance${sessions.length > 1 ? 's' : ''} · volume total ${formatKg(totalVolume)} · édité le ${formatDate(new Date().toISOString())}`,
    ),
    margin,
    74,
  )
  doc.setTextColor(0)

  let cursor = 96
  if (sessions.length === 0) {
    doc.setFontSize(11)
    doc.text('Aucune séance enregistrée.', margin, cursor)
  }

  for (const session of sessions) {
    const heading = pdfSafe(
      `${formatDate(session.performedAt)} · ${session.title}${
        session.durationMinutes ? ` · ${session.durationMinutes} min` : ''
      }`,
    )
    autoTable(doc, {
      startY: cursor,
      margin: { left: margin, right: margin },
      head: [[{ content: heading, colSpan: 5, styles: { halign: 'left' } }]],
      body:
        session.sets.length === 0
          ? [[{ content: 'Aucune série saisie', colSpan: 5, styles: { textColor: 120 } }]]
          : [
              ['Exercice', 'Série', 'Reps', 'Charge', 'Volume'],
              ...session.sets.map((set) => [
                pdfSafe(set.isPersonalRecord ? `${set.exerciseName} (record)` : set.exerciseName),
                String(set.setNumber),
                String(set.reps),
                formatKg(set.weightKg),
                formatKg(set.volume),
              ]),
            ],
      theme: 'striped',
      headStyles: { fillColor: [88, 40, 220], textColor: 255 },
      styles: { fontSize: 9, cellPadding: 4 },
      didParseCell: (data) => {
        if (data.section === 'body' && data.row.index === 0 && session.sets.length > 0) {
          data.cell.styles.fontStyle = 'bold'
          data.cell.styles.fillColor = [238, 234, 252]
        }
      },
    })
    const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY
    cursor = (finalY ?? cursor) + 8
    if (session.notes) {
      doc.setFontSize(9)
      doc.setTextColor(110)
      const lines = doc.splitTextToSize(pdfSafe(`Notes : ${session.notes}`), 515) as string[]
      const placed = placeOnPage(cursor, 6 + lines.length * 11, doc.internal.pageSize.getHeight())
      if (placed.newPage) doc.addPage()
      doc.text(lines, margin, placed.y + 6)
      doc.setTextColor(0)
      cursor = placed.y + 6 + lines.length * 11
    }
    cursor += 12
  }

  const pages = doc.getNumberOfPages()
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page)
    doc.setFontSize(8)
    doc.setTextColor(150)
    doc.text(`Page ${page} / ${pages}`, 555, 820, { align: 'right' })
  }
  return doc.output('blob')
}
