export { downloadBlob } from '@/lib/download'

export function exportFileName(extension: 'csv' | 'pdf') {
  return `carnet-fitcoach-${new Date().toISOString().slice(0, 10)}.${extension}`
}
