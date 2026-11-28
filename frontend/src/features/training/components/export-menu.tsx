import { Download, FileSpreadsheet, FileText, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useSession } from '@/lib/auth/session'

import { downloadBlob, exportFileName } from '../export/download'
import { buildSessionsCsv } from '../export/sessions-csv'
import type { TrainingSession } from '../schemas'

/** Exporte le carnet affiché en CSV (tableur) ou en PDF (à garder ou à imprimer). */
export function ExportMenu({ sessions }: { sessions: TrainingSession[] | undefined }) {
  const user = useSession((s) => s.user)
  const [busy, setBusy] = useState(false)
  const empty = !sessions || sessions.length === 0

  function exportCsv() {
    if (!sessions) return
    downloadBlob(
      new Blob([buildSessionsCsv(sessions)], { type: 'text/csv;charset=utf-8' }),
      exportFileName('csv'),
    )
    toast.success('Carnet exporté en CSV')
  }

  async function exportPdf() {
    if (!sessions) return
    setBusy(true)
    try {
      const { buildSessionsPdf } = await import('../export/sessions-pdf')
      const owner = user ? `${user.firstName} ${user.lastName}` : 'Athlète'
      downloadBlob(await buildSessionsPdf(sessions, owner), exportFileName('pdf'))
      toast.success('Carnet exporté en PDF')
    } catch {
      toast.error('Export PDF impossible, réessayez.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" disabled={empty || busy}>
          {busy ? <Loader2 className="animate-spin" /> : <Download />} Exporter
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={exportCsv}>
          <FileSpreadsheet /> Tableur (CSV)
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void exportPdf()}>
          <FileText /> Document (PDF)
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
