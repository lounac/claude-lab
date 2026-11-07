// Der Verlauf einer Stelle: datierte Einträge (E-Mails, Telefonate, Gespräche, Notizen).
// Tabelle aspira.application_verlauf (Migration 004).

// Erlaubte Arten – muss zur Check-Constraint application_verlauf_art_check passen.
export const VERLAUF_ARTEN = [
  'email_erhalten',
  'email_gesendet',
  'telefonat',
  'gespraech',
  'notiz',
] as const

export type VerlaufArt = (typeof VERLAUF_ARTEN)[number]

// Anzeige je Art: Beschriftung + Icon.
// Record<VerlaufArt, …> → TypeScript meckert, falls eine Art vergessen wird.
export const VERLAUF_ART_INFO: Record<VerlaufArt, { titel: string; icon: string }> = {
  email_erhalten: { titel: 'E-Mail erhalten', icon: 'mdi-email-arrow-left-outline' },
  email_gesendet: { titel: 'E-Mail gesendet', icon: 'mdi-email-arrow-right-outline' },
  telefonat: { titel: 'Telefonat', icon: 'mdi-phone-outline' },
  gespraech: { titel: 'Gespräch', icon: 'mdi-account-voice' },
  notiz: { titel: 'Notiz', icon: 'mdi-note-text-outline' },
}

// Ein Eintrag, wie er in der Datenbank steht.
export interface VerlaufEintrag {
  id: string
  application_id: string // zu welcher Stelle der Eintrag gehört
  user_id: string
  datum: string // 'JJJJ-MM-TT' – wann es passiert ist (nicht wann eingetragen)
  art: VerlaufArt
  betreff: string | null // optional, z. B. der E-Mail-Betreff
  text: string
  created_at: string // wann eingetragen (für die Reihenfolge am selben Tag)
}

// Beim Anlegen/Bearbeiten füllt man nur diese Felder aus.
export type VerlaufInput = Pick<VerlaufEintrag, 'datum' | 'art' | 'betreff' | 'text'>

// Kopfzeile eines zugeklappten Eintrags: der Betreff, sonst die erste nicht-leere Textzeile.
export function verlaufKopf(eintrag: Pick<VerlaufEintrag, 'betreff' | 'text'>): string {
  const betreff = eintrag.betreff?.trim()
  if (betreff) return betreff
  return eintrag.text.split('\n').find((zeile) => zeile.trim())?.trim() ?? ''
}

// Neuestes Datum zuerst; am selben Tag der zuletzt eingetragene zuerst.
// Gibt eine NEUE Liste zurück (die übergebene bleibt unverändert).
export function verlaufSortieren(liste: VerlaufEintrag[]): VerlaufEintrag[] {
  return [...liste].sort(
    (a, b) => b.datum.localeCompare(a.datum) || b.created_at.localeCompare(a.created_at),
  )
}
