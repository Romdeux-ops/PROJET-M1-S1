/**
 * Caractères que les polices PDF standard (WinAnsi) savent dessiner, en plus du latin de base et du
 * Latin-1 : œ, €, guillemets et tirets typographiques, points de suspension, puces...
 */
const WIN_ANSI_EXTRA = new Set([
  0x0152, 0x0153, 0x0160, 0x0161, 0x0178, 0x017d, 0x017e, 0x0192, 0x02c6, 0x02dc, 0x2013, 0x2014,
  0x2018, 0x2019, 0x201a, 0x201c, 0x201d, 0x201e, 0x2020, 0x2021, 0x2022, 0x2026, 0x2030, 0x2039,
  0x203a, 0x20ac, 0x2122,
])

/**
 * Ordonnee a utiliser pour un bloc de hauteur `needed` : inchangee s'il tient sur la page, sinon haut d'une
 * nouvelle page. Sans cela, un texte pose a la main (notes) apres un tableau pouvait etre coupe en bas de page.
 */
export function placeOnPage(
  cursor: number,
  needed: number,
  pageHeight: number,
  margin = 40,
  footer = 40,
) {
  if (cursor + needed <= pageHeight - footer) return { y: cursor, newPage: false }
  return { y: margin, newPage: true }
}

const REPLACEMENTS: Record<string, string> = { '→': '->', '★': '*', '✓': 'v' }

/**
 * Prépare un texte pour jsPDF. Un seul caractère hors de cette plage (une étoile, une flèche, un
 * emoji saisi dans un nom d'exercice...) fait afficher TOUTE la chaîne en signes espacés et illisibles :
 * on remplace ce qu'on sait, et on retire le reste.
 */
export function pdfSafe(text: string) {
  let out = ''
  for (const char of text) {
    const code = char.codePointAt(0)!
    if (REPLACEMENTS[char] !== undefined) out += REPLACEMENTS[char]
    else if (
      code === 0x0a ||
      (code >= 0x20 && code <= 0x7e) ||
      (code >= 0xa0 && code <= 0xff) ||
      WIN_ANSI_EXTRA.has(code)
    ) {
      out += char
    }
  }
  return out
}
