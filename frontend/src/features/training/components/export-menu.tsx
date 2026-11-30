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

import { trainingApi } from '../api/training-api'
import { downloadBlob, exportFileName } from '../export/download'
import { buildSessionsCsv } from '../export/sessions-csv'
import type { TrainingSession } from '../schemas'

/** Exporte le carnet affiché en CSV (tableur) ou en PDF (à garder ou à imprimer). */
export function ExportMenu({ sessions }: { sessions: TrainingSession[] | undefined }) {
  const user = useSession((s) => s.user)
  const [busy, setBusy] = useState(false)
  const empty = !sessions || sessions.length === 0

  // Le tableau n'affiche que les 100 dernieres séances : l'export relit tout le carnet, page par page.
  async function exportCsv() {
    setBusy(true)
    try {
      const all = await trainingApi.listAll()
      downloadBlob(
        new Blob([buildSessionsCsv(all)], { type: 'text/csv;charset=utf-8' }),
        exportFileName('csv'),
      )
      toast.success(`Carnet exporté en CSV · ${all.length} séance${all.length > 1 ? 's' : ''}`)
    } catch {
      toast.error('Export CSV impossible, réessayez.')
    } finally {
      setBusy(false)
    }
  }

  async function exportPdf() {
    setBusy(true)
    try {
      const all = await trainingApi.listAll()
      const { buildSessionsPdf } = await import('../export/sessions-pdf')
      const owner = user ? `${user.firstName} ${user.lastName}` : 'Athlète'
      downloadBlob(await buildSessionsPdf(all, owner), exportFileName('pdf'))
      toast.success(`Carnet exporté en PDF · ${all.length} séance${all.length > 1 ? 's' : ''}`)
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
        <DropdownMenuItem onSelect={() => void exportCsv()}>
          <FileSpreadsheet /> Tableur (CSV)
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void exportPdf()}>
          <FileText /> Document (PDF)
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
