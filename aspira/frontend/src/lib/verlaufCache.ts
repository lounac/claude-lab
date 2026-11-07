// Lokale Kopie des Verlaufs im Browser (localStorage) – damit die Einträge
// auch offline lesbar sind. Gespeichert wird je Stelle der zuletzt geladene Stand.

import type { VerlaufEintrag } from '../types/verlauf'

const KEY = 'bt_verlauf_cache'

// Stellen-id → Einträge
export type VerlaufProStelle = Record<string, VerlaufEintrag[]>

export function verlaufCacheLesen(): VerlaufProStelle {
  try {
    const roh = localStorage.getItem(KEY)
    const wert: unknown = roh ? JSON.parse(roh) : {}
    // Nur ein echtes Objekt akzeptieren (kein Array, kein null)
    return wert && typeof wert === 'object' && !Array.isArray(wert) ? (wert as VerlaufProStelle) : {}
  } catch {
    return {} // defekter/abgelehnter Speicher → einfach leer
  }
}

export function verlaufCacheSchreiben(proStelle: VerlaufProStelle) {
  try {
    localStorage.setItem(KEY, JSON.stringify(proStelle))
  } catch {
    // Speicher voll oder blockiert → ignorieren (nicht kritisch)
  }
}

export function verlaufCacheLeeren() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // ignorieren
  }
}
