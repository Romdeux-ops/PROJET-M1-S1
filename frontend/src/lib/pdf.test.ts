import { pdfSafe } from './pdf'

describe('pdfSafe', () => {
  it('garde le français, les guillemets et les tirets typographiques', () => {
    const text = 'Développé couché — « œuvre » d’été, 80 €'
    expect(pdfSafe(text)).toBe(text)
  })

  it('remplace les symboles connus par un équivalent lisible', () => {
    expect(pdfSafe('Squat ★')).toBe('Squat *')
    expect(pdfSafe('A → B')).toBe('A -> B')
  })

  it('retire ce que la police ne sait pas dessiner (emoji, symboles) sans toucher au reste', () => {
    expect(pdfSafe('Course 🏃 du matin ✨')).toBe('Course  du matin ')
    expect(pdfSafe('日本語 ok')).toBe(' ok')
  })

  it('conserve les retours à la ligne', () => {
    expect(pdfSafe('a\nb')).toBe('a\nb')
  })
})
