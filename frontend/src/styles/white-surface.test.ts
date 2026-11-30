/// <reference types="node" />
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

/**
 * Un fond blanc fixe avec une couleur de texte qui suit le theme (`text-foreground`, `text-primary`...) est
 * illisible en mode sombre : le texte devient clair sur du blanc. Le bouton « Enregistrer une seance » du tableau
 * de bord et celui de la page d'accueil l'etaient. Le contraste n'est pas vu par les tests en jsdom (pas de
 * styles) : on garde la regle par une lecture du code. Utiliser une couleur fixe (`text-neutral-900`).
 */
function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return sourceFiles(path)
    return /\.tsx$/.test(name) && !/\.test\./.test(name) ? [path] : []
  })
}

const THEME_TEXT =
  /(^|\s)text-(foreground|primary|accent-foreground|muted-foreground|card-foreground)(\s|$)/

describe('surfaces blanches fixes', () => {
  it("n'ont jamais un texte dont la couleur change avec le theme", () => {
    const offenders: string[] = []
    for (const file of sourceFiles(join(process.cwd(), 'src'))) {
      const code = readFileSync(file, 'utf-8')
      for (const match of code.matchAll(/className=(?:"([^"]*)"|\{?`([^`]*)`)/g)) {
        const classes = match[1] ?? match[2] ?? ''
        const tokens = classes.split(/\s+/)
        // Fond blanc plein (pas de variante sombre qui le change) avec une couleur de texte themee.
        const whiteBackground =
          tokens.includes('bg-white') && !tokens.some((t) => t.startsWith('dark:bg-'))
        if (whiteBackground && THEME_TEXT.test(` ${classes} `))
          offenders.push(`${file.split('/src/')[1]} : ${classes}`)
      }
    }
    expect(offenders).toEqual([])
  })
})
