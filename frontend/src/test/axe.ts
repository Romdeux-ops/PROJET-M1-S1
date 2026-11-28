import axe from 'axe-core'

/**
 * Règles WCAG A et AA sur un fragment rendu. Le contraste des couleurs est exclu : jsdom ne calcule ni styles
 * ni mise en page, il est vérifié par `styles/*-contrast.test.ts` et par l'audit axe dans un vrai navigateur.
 */
export async function accessibilityViolations(container: Element) {
  const results = await axe.run(container, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  })
  return results.violations.map(
    (v) => `${v.id} (${v.impact}) : ${v.nodes.map((n) => n.html.slice(0, 90)).join(' | ')}`,
  )
}
