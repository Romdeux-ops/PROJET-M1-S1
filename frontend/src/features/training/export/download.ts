/** Déclenche le téléchargement d'un fichier généré côté navigateur. */
export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.append(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function exportFileName(extension: 'csv' | 'pdf') {
  return `carnet-fitcoach-${new Date().toISOString().slice(0, 10)}.${extension}`
}
