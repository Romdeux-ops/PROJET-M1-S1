import { slugify } from './download'

describe('slugify', () => {
  it('retire accents, majuscules et caractères spéciaux', () => {
    expect(slugify('Prise de masse — 4 jours « Œuvre » !')).toBe('prise-de-masse-4-jours-uvre')
    expect(slugify('Développé couché')).toBe('developpe-couche')
  })

  it('ne renvoie jamais un nom vide ni trop long', () => {
    expect(slugify('★★★', 'programme')).toBe('programme')
    expect(slugify('a'.repeat(200)).length).toBeLessThanOrEqual(60)
  })
})
