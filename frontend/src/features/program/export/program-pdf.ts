import { pdfSafe } from '@/lib/pdf'

import { CATEGORY_LABELS, LEVEL_LABELS, type Program } from '../schemas'

function formatRest(seconds: number) {
  if (seconds === 0) return '-'
  if (seconds < 60) return `${seconds} s`
  const minutes = Math.floor(seconds / 60)
  const rest = seconds % 60
  return rest === 0 ? `${minutes} min` : `${minutes} min ${rest} s`
}

/** Programme en PDF : en-tête, description, puis un tableau par jour (ou « Jour de repos »). */
export async function buildProgramPdf(program: Program) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ])
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const margin = 40
  const width = doc.internal.pageSize.getWidth() - margin * 2

  doc.setFontSize(20)
  const titleLines = doc.splitTextToSize(pdfSafe(program.title), width) as string[]
  doc.text(titleLines, margin, 56)
  let cursor = 56 + titleLines.length * 24

  doc.setFontSize(10)
  doc.setTextColor(110)
  doc.text(
    pdfSafe(
      `${CATEGORY_LABELS[program.category]} - ${LEVEL_LABELS[program.level]} - par ${program.ownerName}` +
        ` - ${program.days.length} jour${program.days.length > 1 ? 's' : ''}`,
    ),
    margin,
    cursor,
  )
  doc.setTextColor(0)
  cursor += 18

  if (program.description) {
    doc.setFontSize(10)
    const lines = doc.splitTextToSize(pdfSafe(program.description), width) as string[]
    doc.text(lines, margin, cursor)
    cursor += lines.length * 13 + 6
  }
  cursor += 8

  if (program.days.length === 0) {
    doc.setFontSize(11)
    doc.text('Ce programme ne contient encore aucun jour.', margin, cursor)
  }

  for (const day of [...program.days].sort((a, b) => a.position - b.position)) {
    // Un jour deja nomme « Jour 3 » n'a pas besoin du prefixe.
    const heading = pdfSafe(
      /^jour\s*\d+/i.test(day.name) ? day.name : `Jour ${day.position + 1} - ${day.name}`,
    )
    autoTable(doc, {
      startY: cursor,
      margin: { left: margin, right: margin },
      head: [[{ content: heading, colSpan: 4, styles: { halign: 'left' } }]],
      body: day.restDay
        ? [[{ content: 'Jour de repos', colSpan: 4, styles: { textColor: 120 } }]]
        : day.exercises.length === 0
          ? [[{ content: 'Aucun exercice', colSpan: 4, styles: { textColor: 120 } }]]
          : [
              ['Exercice', 'Séries x reps', 'Repos', 'Notes'],
              ...[...day.exercises]
                .sort((a, b) => a.position - b.position)
                .map((e) => [
                  pdfSafe(e.exerciseName),
                  `${e.sets} x ${pdfSafe(e.reps)}`,
                  formatRest(e.restSeconds),
                  pdfSafe(e.notes ?? ''),
                ]),
            ],
      theme: 'striped',
      headStyles: { fillColor: [88, 40, 220], textColor: 255 },
      styles: { fontSize: 9, cellPadding: 4 },
      columnStyles: { 1: { cellWidth: 80 }, 2: { cellWidth: 60 } },
      didParseCell: (data) => {
        if (
          data.section === 'body' &&
          data.row.index === 0 &&
          day.exercises.length > 0 &&
          !day.restDay
        ) {
          data.cell.styles.fontStyle = 'bold'
          data.cell.styles.fillColor = [238, 234, 252]
        }
      },
    })
    const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY
    cursor = (finalY ?? cursor) + 14
  }

  const pages = doc.getNumberOfPages()
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page)
    doc.setFontSize(8)
    doc.setTextColor(150)
    doc.text('Généré avec FitCoach', margin, 820)
    doc.text(`Page ${page} / ${pages}`, 555, 820, { align: 'right' })
  }
  return doc.output('blob')
}
