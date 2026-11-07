// Der "Bauplan" einer Bewerbung – an EINER Stelle definiert und überall wiederverwendet.

// Die erlaubten Status-Werte, in sinnvoller Pipeline-Reihenfolge.
// Zwei mögliche Startpunkte: "interessant" (ich werde aktiv) oder
// "Telefonat nach Recruiter-Anfrage" (Firma/Recruiter meldet sich zuerst).
//   interessant / Telefonat nach Recruiter-Anfrage → in vorbereitung → beworben
//     → 1. interview → 2. interview → warte auf Rückmeldung → zusage/absage/zurückgezogen
// "as const" friert die Liste ein, damit TypeScript die einzelnen Werte als Typ kennt.
export const APPLICATION_STATUSES = [
  'interessant', // Wunschfirma, noch nicht beworben
  'Telefonat nach Recruiter-Anfrage', // Recruiter meldet sich unaufgefordert (z.B. LinkedIn), Call vereinbart
  'in vorbereitung', // Bewerbung angefangen, noch nicht abgeschickt
  'beworben',
  '1. interview',
  '2. interview',
  'warte auf Rückmeldung', // nach einem Interview, Ergebnis noch offen
  'zusage',
  'absage',
  'zurückgezogen', // selbst zurückgezogen (z.B. anderer Job gefunden, kein Interesse mehr)
] as const

// Daraus leitet TypeScript automatisch den erlaubten Typ ab.
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number]

// Wie wurde die Bewerbung abgeschickt? Feste Liste, damit die Werte einheitlich bleiben.
// (Getrennt von "source" = WO die Stelle gefunden wurde.)
export const BEWERBUNGSWEGE = [
  'E-Mail',
  'Online-Formular / Bewerberportal',
  'LinkedIn Easy Apply / Jobbörse',
  'über Recruiter',
  'persönlich / Messe',
  'Post',
  'Sonstiges',
] as const

export type Bewerbungsweg = (typeof BEWERBUNGSWEGE)[number]

// Einträge mit diesem Status stehen auf der Merkliste statt in "Meine Stellen".
export const MERKLISTEN_STATUS: ApplicationStatus = 'interessant'

// Zu welcher Liste gehört ein Eintrag mit diesem Status? (für Zurück-Wege)
export function listenPfad(status: ApplicationStatus): '/merkliste' | '/' {
  return status === MERKLISTEN_STATUS ? '/merkliste' : '/'
}

// So sieht eine vollständige Bewerbung aus, wie sie in der Datenbank gespeichert ist.
export interface Application {
  id: string // eindeutige Kennung (uuid), vergibt die Datenbank
  user_id: string // wem die Bewerbung gehört (für den Login-Schutz)
  company_name: string // Firmenname
  position: string // Stellenbezeichnung
  status: ApplicationStatus // aktueller Stand (siehe oben)
  source: string | null // wo gefunden: LinkedIn, StepStone, Website … (optional)
  application_channel: Bewerbungsweg | null // wie beworben: E-Mail, Online-Formular … (optional)
  contact_person: string | null // Ansprechpartner:in / Kontakt (optional)
  application_date: string | null // Bewerbungsdatum als Text 'JJJJ-MM-TT' (optional)
  job_url: string | null // Link zur Stellenanzeige (optional)
  job_description: string | null // Stellenbeschreibung/Anforderungen (für die KI-Analyse)
  cover_letter: string | null // das tatsächlich verschickte Anschreiben (nur Ablage, keine KI)
  notes: string | null // freie Notizen (optional)
  next_deadline: string | null // nächster Termin als Text 'JJJJ-MM-TT' (optional, z.B. Frist oder Gesprächstermin)
  interview_chance: number | null // Selbsteinschätzung: Chance auf Einladung zum Erstgespräch, 0-100 (optional)
  last_analysis: string | null // zuletzt gespeicherte KI-Stärken-Analyse
  analyzed_at: string | null // wann zuletzt analysiert (ISO-Zeit)
  gaps: string | null // "Was mir noch fehlt für die Stelle" (aus der Analyse)
  created_at: string // automatisch: wann angelegt
  updated_at: string // automatisch: wann zuletzt geändert
}

// Beim Anlegen oder Bearbeiten füllt man nur DIESE Felder aus.
// id, user_id, created_at und updated_at vergibt die Datenbank automatisch.
export type ApplicationInput = Pick<
  Application,
  | 'company_name'
  | 'position'
  | 'status'
  | 'source'
  | 'application_channel'
  | 'contact_person'
  | 'application_date'
  | 'job_url'
  | 'job_description'
  | 'cover_letter'
  | 'notes'
  | 'next_deadline'
  | 'interview_chance'
>
