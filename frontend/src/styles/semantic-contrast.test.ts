/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

// Vitest remplace les CSS importes par du vide : on lit le fichier directement (voir palette-contrast.test.ts).
const css = readFileSync(join(process.cwd(), 'src/styles/globals.css'), 'utf-8')
const light = /:root\s*\{([^}]*)\}/.exec(css)![1]!
const dark = /\.dark\s*\{([^}]*)\}/.exec(css)![1]!
/** Teinte de la palette par defaut (Aurora) : les jetons d'accent en dependent. */
const HUE = Number(/--hue:\s*([\d.]+)/.exec(light)![1])

type Rgb = [number, number, number]

/** OKLCH vers sRGB (valeurs 0-1, encodees gamma, ecretees). */
function toSrgb(L: number, C: number, hue: number): Rgb {
  const a = C * Math.cos((hue * Math.PI) / 180)
  const b = C * Math.sin((hue * Math.PI) / 180)
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  const lin = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) => Math.min(1, Math.max(0, v)))
  return lin.map((v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)) as Rgb
}

function luminance([r, g, b]: Rgb) {
  const f = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
}

function contrast(a: Rgb, b: Rgb) {
  const [x, y] = [luminance(a), luminance(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

/** Teinte translucide posee sur un fond (ex. `bg-success/15`), melangee comme le fait le navigateur (sRGB). */
function tint(color: Rgb, over: Rgb, alpha: number): Rgb {
  return color.map((c, i) => c * alpha + over[i]! * (1 - alpha)) as Rgb
}

/** Lit un jeton `--nom: oklch(L C h)` (sans variables imbriquees) ; suit `var(--autre)` d'un niveau. */
function token(rawBlock: string, name: string): Rgb {
  // `var(--hue)` contient une parenthese : on le remplace avant de lire l'oklch.
  const block = rawBlock.replaceAll('var(--hue)', String(HUE))
  const match = new RegExp(`--${name}:\\s*(oklch\\(([^)]*)\\)|var\\(--([\\w-]+)\\))`).exec(block)
  if (!match) throw new Error(`--${name} introuvable`)
  if (match[3]) return token(block, match[3])
  const [L, C, h] = match[2]!.trim().split(/\s+/).map(Number) as [number, number, number]
  return toSrgb(L, C, h)
}

const AA = 4.5

describe('contraste des couleurs semantiques (WCAG AA, texte de 4,5:1)', () => {
  describe('mode clair', () => {
    const background = token(light, 'background')
    const card = token(light, 'card')

    for (const name of ['muted-foreground', 'success', 'destructive', 'warning-text']) {
      const color = token(light, name)

      it(`${name} est lisible sur la carte et sur le fond`, () => {
        expect(contrast(color, card)).toBeGreaterThanOrEqual(AA)
        expect(contrast(color, background)).toBeGreaterThanOrEqual(AA)
      })
    }

    for (const name of ['success', 'destructive', 'warning-text']) {
      it(`${name} reste lisible sur sa propre teinte a 15 % (pastille, badge)`, () => {
        const color = token(light, name === 'warning-text' ? 'warning' : name)
        const text = token(light, name)
        expect(contrast(text, tint(color, card, 0.15))).toBeGreaterThanOrEqual(AA)
        expect(contrast(text, tint(color, background, 0.15))).toBeGreaterThanOrEqual(AA)
      })
    }

    it('le texte de la barre laterale active reste lisible (accent)', () => {
      expect(
        contrast(token(light, 'accent-foreground'), token(light, 'accent')),
      ).toBeGreaterThanOrEqual(AA)
    })
  })

  describe('mode sombre', () => {
    const background = token(dark, 'background')
    const card = token(dark, 'card')

    for (const name of [
      'foreground',
      'muted-foreground',
      'success',
      'destructive',
      'warning-text',
    ]) {
      const color = token(dark, name)

      it(`${name} est lisible sur la carte et sur le fond`, () => {
        expect(contrast(color, card)).toBeGreaterThanOrEqual(AA)
        expect(contrast(color, background)).toBeGreaterThanOrEqual(AA)
      })
    }

    it('le texte accentue reste lisible sur son fond', () => {
      expect(
        contrast(token(dark, 'accent-foreground'), token(dark, 'accent')),
      ).toBeGreaterThanOrEqual(AA)
    })
  })

  it('le jaune d’avertissement sert aux remplissages : son texte passe par --warning-text', () => {
    expect(css).toContain('--color-warning-text: var(--warning-text)')
  })
})
