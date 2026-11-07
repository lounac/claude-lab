import { describe, it, expect } from 'vitest'
import { verlaufKopf, verlaufSortieren } from './verlauf'
import type { VerlaufEintrag } from './verlauf'

function eintrag(teil: Partial<VerlaufEintrag>): VerlaufEintrag {
  return {
    id: 'x',
    application_id: 'a',
    user_id: 'u',
    datum: '2026-11-07',
    art: 'notiz',
    betreff: null,
    text: '',
    created_at: '2026-11-07T10:00:00Z',
    ...teil,
  }
}

describe('verlaufKopf', () => {
  it('nimmt den Betreff, wenn vorhanden', () => {
    expect(verlaufKopf({ betreff: '  Einladung  ', text: 'Hallo' })).toBe('Einladung')
  })

  it('nimmt sonst die erste nicht-leere Textzeile', () => {
    expect(verlaufKopf({ betreff: null, text: '\n  \nGuten Tag Frau X,\nwir freuen uns' })).toBe(
      'Guten Tag Frau X,',
    )
  })

  it('behandelt einen leeren Betreff wie keinen', () => {
    expect(verlaufKopf({ betreff: '   ', text: 'Rückruf' })).toBe('Rückruf')
  })
})

describe('verlaufSortieren', () => {
  it('sortiert neuestes Datum zuerst, am selben Tag den zuletzt eingetragenen zuerst', () => {
    const alt = eintrag({ id: 'alt', datum: '2026-10-01' })
    const heuteFrueh = eintrag({ id: 'frueh', created_at: '2026-11-07T08:00:00Z' })
    const heuteSpaet = eintrag({ id: 'spaet', created_at: '2026-11-07T18:00:00Z' })
    const sortiert = verlaufSortieren([alt, heuteFrueh, heuteSpaet])
    expect(sortiert.map((e) => e.id)).toEqual(['spaet', 'frueh', 'alt'])
  })

  it('verändert die übergebene Liste nicht', () => {
    const liste = [eintrag({ id: '1', datum: '2026-01-01' }), eintrag({ id: '2' })]
    verlaufSortieren(liste)
    expect(liste.map((e) => e.id)).toEqual(['1', '2'])
  })
})
