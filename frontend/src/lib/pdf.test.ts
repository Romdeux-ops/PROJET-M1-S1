import { pdfSafe, placeOnPage } from './pdf'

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

describe('placeOnPage', () => {
  const page = 842

  it('garde la position quand le bloc tient sur la page', () => {
    expect(placeOnPage(300, 100, page)).toEqual({ y: 300, newPage: false })
  })

  it('passe à une nouvelle page quand le bloc dépasserait le bas (pied de page compris)', () => {
    expect(placeOnPage(780, 60, page)).toEqual({ y: 40, newPage: true })
  })

  it('accepte un bloc qui finit exactement au-dessus du pied de page', () => {
    expect(placeOnPage(700, 102, page)).toEqual({ y: 700, newPage: false })
    expect(placeOnPage(700, 103, page)).toEqual({ y: 40, newPage: true })
  })
})
