# Aspira – technische Dokumentation

Begleiter für Bewerbung & Karriere: Stellen/Bewerbungen verwalten und den Übergang in die Arbeitslosigkeit
organisieren.

Diese Doku erklärt **Architektur, Aufbau, Datenmodell, Abläufe, Sicherheit, Tests/CI und Deployment** – als
Nachschlagewerk und zum Einarbeiten.

---

## 1. Überblick

Aspira ist eine reine **Frontend-App** (`aspira/frontend`, Vue-3-PWA auf Vercel) ohne eigenes Backend.
Daten und Login laufen direkt über **Supabase** (Postgres + Auth).

---

## 2. Architektur

```mermaid
flowchart TD
    User([Nutzerin])
    subgraph Browser["Browser – Vue 3 PWA (Vercel)"]
        FE[Views · Pinia-Stores · Composables]
    end
    SB[("Supabase\nPostgres + Auth\n(Row Level Security)")]

    User --> FE
    FE -- "Login + CRUD\n(anon-Key, direkt, RLS)" --> SB
```

**Kernidee:** Das Frontend spricht für **Login und alle CRUD-Aktionen direkt mit Supabase** – abgesichert
durch Row Level Security (RLS). Die Begründung steht in
[Abschnitt 10](#10-architektur-entscheidungen--trade-offs).

---

## 3. Tech-Stack

| Schicht | Technologien |
|---|---|
| Frontend | Vue 3 + TypeScript, Vuetify 4, Pinia, Vue Router, Vite, vite-plugin-pwa |
| Daten & Auth | Supabase (Postgres, Auth, Row Level Security) |
| Tests | Vitest |
| CI/CD | GitHub Actions; Vercel, Auto-Deploy bei Push auf `main` |

---

## 4. Projektstruktur

```
aspira/
├── frontend/
│   └── src/
│       ├── views/         # Seiten (ApplicationList, MerklisteView, ApplicationDetail, ApplicationForm,
│       │                  #         AgenturView, UeberAspiraView, AuthView)
│       ├── components/     # auth/ · applications/ · agentur/
│       ├── stores/         # Pinia: auth, applications, verlauf, agentur
│       ├── composables/    # useOnline
│       ├── lib/            # supabase, authErrors, applicationsCache, verlaufCache, fehler, datum, sortierung
│       ├── types/          # application, verlauf, agentur
│       ├── router/         # Routen + Login-Guard
│       ├── App.vue         # App-Bar + Layout
│       └── main.ts         # Einstieg: Pinia, Vuetify(Theme), Router
└── supabase/               # schema.sql, Migrationen, Prüfungen, Sicherung
```

---

## 5. Frontend im Detail

- **`index.html` – Selbstheilung nach Updates:** Ein kleines Skript im `<head>` beobachtet, ob die App ihre
  eigenen Dateien (`/assets/…`) laden kann. Liefert der Service Worker noch eine alte Startseite aus, deren
  Dateien es nicht mehr gibt, entfernt es Service Worker und Zwischenspeicher und lädt einmal neu (nur online,
  höchstens einmal pro Sitzung). Ohne das bliebe die Seite weiß. `main.ts` setzt den Merker nach dem Start
  zurück. Passend dazu leitet `vercel.json` fehlende Dateien unter `/assets/` nicht mehr auf `index.html` um.
- **`main.ts`** – richtet Pinia, Vuetify (mit Marken-Orange `#F39200` als `primary`) und den Router ein und
  lädt **vor** dem ersten Routen-Guard die Session (`useAuthStore().init()`).
- **`App.vue`** – durchgehende App-Bar: links Bereichswechsel `Stellen | Agentur`, mittig „Aspira", rechts
  Utilities (Theme, Über, Logout; auf dem Handy im ⋮-Menü). Plus Offline-Banner.
- **Views**
  - `ApplicationList` – Stellen-Liste mit Status-Filter.
  - `MerklisteView` – Stellen mit Status „interessant".
  - `ApplicationForm` – Anlegen/Bearbeiten einer Stelle.
  - `ApplicationDetail` – Detail einer Stelle inkl. Verlauf.
  - `AgenturView` – Termine + 3 Checklisten (Angebote, ALG-Fahrplan, Unterlagen).
  - `UeberAspiraView` – „Über Aspira".
  - `AuthView` – Login.
- **Stores (Pinia, Setup-Stil)**
  - `auth` – Session, `signIn/signOut`, lauscht auf Auth-Änderungen.
  - `applications` – CRUD der Stellen + Offline-Cache (`applicationsCache`).
  - `verlauf` – Verlaufs-Einträge je Stelle + Offline-Cache (`verlaufCache`).
  - `agentur` – Termine-CRUD + Checklisten-Zustand (`setErledigt`).
- **Composables** – `useOnline` (Online-Status).
- **lib** – `supabase` (Client), `authErrors` (DE-Fehlertexte), `applicationsCache` / `verlaufCache`
  (localStorage), `fehler` (`freundlicherFehler`), `datum` (Datumsformate), `sortierung`.
- **Wiederverwendbare Komponente** – `agentur/ChecklisteSection.vue` rendert alle drei Checklisten
  datengetrieben (Props: Titel, Icon, Punkte, `typ`, Fortschritt).

---

## 6. Datenmodell (Supabase)

```mermaid
erDiagram
    AUTH_USERS ||--o{ APPLICATIONS : "user_id"
    APPLICATIONS ||--o{ APPLICATION_VERLAUF : "application_id"
    AUTH_USERS ||--o{ AGENTUR_TERMINE : "user_id"
    AUTH_USERS ||--o{ AGENTUR_AUFGABEN : "user_id"
    APPLICATIONS {
        string company_name
        string position
        string status
        date application_date
        string job_description
    }
    APPLICATION_VERLAUF {
        date datum
        string art
        string betreff
        string text
    }
    AGENTUR_TERMINE {
        string titel
        timestamptz datum
        string ort
        string notiz
    }
    AGENTUR_AUFGABEN {
        string schluessel "PK mit user_id"
        string typ "fahrplan | unterlagen | angebote"
        bool erledigt
    }
```

- Jede Tabelle hat eine `user_id`-Spalte (Verweis auf `auth.users`).
- **Row Level Security** auf allen Tabellen: Policy `auth.uid() = user_id` → jede:r sieht/ändert nur die
  eigenen Zeilen. Rechte (`select/insert/update/delete`) sind an die Rolle `authenticated` vergeben.
- `agentur_aufgaben` speichert nur **den Zustand** der fest im Frontend definierten Checklisten-Punkte
  (Primärschlüssel `user_id + schluessel`, Upsert).
- Die Tabelle `cv` und die Spalten `last_analysis`, `analyzed_at`, `gaps` der früheren KI-Stärken-Analyse
  entfernt Migration `007`.

---

## 7. Wichtige Abläufe

**Login / Session**

```mermaid
flowchart LR
    A[AuthView: E-Mail + Passwort] --> B[auth-Store: signIn]
    B --> C[Supabase Auth]
    C -- Session/Token --> B
    B --> D[Router-Guard: eingeloggt?]
    D -- ja --> E[/ Stellen-Liste /]
    D -- nein --> A
```

---

## 8. Sicherheit

- **Daten-Isolation:** Row Level Security (s. o.) – nicht clientseitig, sondern in der DB erzwungen.
- **anon-Key:** Im Browser liegt nur der **öffentliche** Supabase-anon-Key (so vorgesehen). Weitere
  Geheimnisse gibt es nicht.
- **Secrets:** `.env`-Dateien sind gitignored; keine Schlüssel im Code.

---

## 9. Tests & CI

- **Frontend (Vitest):** `authErrors` (DE-Übersetzungen), `applicationsCache` / `verlaufCache`
  (localStorage), `datum`, `fehler`, `sortierung`, Typ-Hilfen in `types/`.
- Ausführen: `npm test` in `frontend`.
- **CI** (`.github/workflows/ci.yml`): testet und baut das Frontend bei jedem Push/PR auf `main`.

---

## 10. Architektur-Entscheidungen & Trade-offs

**Warum direkt zu Supabase, ohne eigenes Backend?**

- Bei einem **Backend-as-a-Service** (Supabase) ist der direkte Zugriff das **vorgesehene** Muster: Auth und
  CRUD sind eingebaut, RLS sichert die Daten – das spart sehr viel Boilerplate (keine CRUD-Endpunkte/DTOs für
  jedes Entity).
- Ein eigener Server wäre nur nötig für etwas, das ein Geheimnis braucht. Das war früher der Claude-Key für die
  KI-Stärken-Analyse (NestJS-Backend auf Render). Die Funktion ist ausgebaut, damit entfällt auch das Backend.

**Alternative – ein eigenes Backend für alles** (Browser → API → DB) wäre ebenfalls legitim (klassische
Schichtenarchitektur, DB gar nicht exponiert), bedeutet aber **deutlich mehr Code** (Controller/Service/DTO je
Entity, eigene Besitzprüfung statt RLS) und einen weiteren Dienst, der gehostet werden muss. Für Aspiras
Umfang überwiegt der schlanke BaaS-Ansatz.

---

## 11. Lokale Entwicklung & Deployment

Siehe [`frontend/README.md`](frontend/README.md) für Setup, Umgebungsvariablen und Befehle. Deployment:
Vercel (Root `aspira/frontend`), automatisch bei Push auf `main`.
