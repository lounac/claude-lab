import { describe, it, expect, beforeEach } from 'vitest'
import { verlaufCacheLesen, verlaufCacheSchreiben, verlaufCacheLeeren } from './verlaufCache'
import type { VerlaufProStelle } from './verlaufCache'

const beispiel = {
  'stelle-1': [{ id: 'e1', text: 'Einladung zum Gespräch' }],
} as unknown as VerlaufProStelle

describe('verlaufCache', () => {
  beforeEach(() => localStorage.clear())

  it('liefert ein leeres Objekt, wenn nichts gespeichert ist', () => {
    expect(verlaufCacheLesen()).toEqual({})
  })

  it('schreibt die Einträge je Stelle und liest sie wieder aus', () => {
    verlaufCacheSchreiben(beispiel)
    expect(verlaufCacheLesen()).toEqual(beispiel)
  })

  it('leeren entfernt die gespeicherte Kopie', () => {
    verlaufCacheSchreiben(beispiel)
    verlaufCacheLeeren()
    expect(verlaufCacheLesen()).toEqual({})
  })

  it('liefert ein leeres Objekt bei defektem oder falschem Inhalt', () => {
    localStorage.setItem('bt_verlauf_cache', 'kein-json{')
    expect(verlaufCacheLesen()).toEqual({})
    localStorage.setItem('bt_verlauf_cache', '[1,2]')
    expect(verlaufCacheLesen()).toEqual({})
  })
})
