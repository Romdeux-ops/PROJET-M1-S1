import { FileDown, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { downloadBlob, slugify } from '@/lib/download'

import type { Program } from '../schemas'

/** Télécharge le programme en PDF (à garder, imprimer ou emporter à la salle). */
export function ExportProgramButton({ program }: { program: Program }) {
  const [busy, setBusy] = useState(false)

  async function exportPdf() {
    setBusy(true)
    try {
      // Charge a la demande : la bibliotheque PDF n'alourdit pas le premier affichage.
      const { buildProgramPdf } = await import('../export/program-pdf')
      downloadBlob(
        await buildProgramPdf(program),
        `programme-${slugify(program.title, 'programme')}.pdf`,
      )
      toast.success('Programme exporté en PDF')
    } catch {
      toast.error('Export PDF impossible, réessayez.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={busy}
      onClick={() => void exportPdf()}
    >
      {busy ? <Loader2 className="animate-spin" /> : <FileDown />} Exporter en PDF
    </Button>
  )
}
