# Aspira

![CI](https://github.com/lounac/claude-lab/actions/workflows/ci.yml/badge.svg)

**Aspira** (von lat. _aspirare_ – „anstreben, aufstreben") ist ein Begleiter für Bewerbung und
Karriere: Stellen und Bewerbungen verwalten und den Übergang in die Arbeitslosigkeit (Agentur-Termine,
ALG-Fahrplan, Unterlagen) organisieren.

## Funktionen

- **Stellen-Pipeline** – Stellen/Bewerbungen mit Status (von „interessant" über „beworben" bis
  „zusage/absage"), Prioritäten und Wunschfirmen; Filter und Statusübersicht.
- **Verlauf je Stelle** – E-Mails, Telefonate, Gespräche und Notizen chronologisch an jeder Stelle.
- **Arbeitsagentur & Übergang** – Termine, Angebote der Agentur, ALG-Fahrplan und Unterlagen-Checkliste.
- **PWA** – installierbar, Offline-Lesezugriff, Hell-/Dunkel-Modus.

## Tech-Stack

- **Frontend:** Vue 3 + TypeScript, Vuetify 4, Pinia, Vue Router, Vite, vite-plugin-pwa
- **Daten & Auth:** Supabase (Postgres + Auth, Row Level Security)
- **Tests:** Vitest
- **Hosting:** Vercel (statisch)

## Architektur

```mermaid
flowchart LR
  subgraph V["Vercel"]
    VH["Statisches Hosting<br/>HTML · JS · Service Worker"]
  end
  subgraph B["Browser / Handy (PWA)"]
    FE["Vue 3 · Vuetify · Pinia<br/>Offline-Cache (localStorage)"]
  end
  subgraph S["Supabase · geteilt mit Sapora · eu-west-1"]
    AUTH["Auth<br/>Login, Session-JWT"]
    DB[("Postgres · Schema aspira · RLS<br/>applications · application_verlauf<br/>agentur_termine · agentur_aufgaben")]
  end

  VH -->|"① App-Dateien"| FE
  FE <-->|"② Login / JWT"| AUTH
  FE <-->|"③ CRUD, anon-Key + JWT"| DB
```

Aspira hat kein eigenes Backend. Das Frontend redet für Login und CRUD **direkt** mit Supabase,
abgesichert durch Row Level Security. Vercel liefert nur die gebaute App aus, ohne eigene Logik.

| # | Von ↔ Nach | Was fließt | Wie |
|---|---|---|---|
| ① | Vercel → Browser | Die gebaute App (HTML, JS, CSS, Service Worker) | HTTPS beim Öffnen und bei Updates, danach aus dem PWA-Cache |
| ② | Browser ↔ Supabase Auth | → E-Mail + Passwort · ← Session mit JWT | supabase-js mit dem öffentlichen anon-Key |
| ③ | Browser ↔ Postgres | ↔ Stellen, Verlauf, Termine, Checklisten | PostgREST mit anon-Key + JWT; RLS filtert auf die eigene `user_id` |

**Gemeinsames Supabase-Projekt:** Aspira teilt sich das Supabase-Projekt mit der App Sapora. Die
Tabellen sind durch Schemas getrennt (`aspira` bzw. `public`), **Auth ist aber gemeinsam**: dieselbe
Nutzerliste, dieselben Auth-Einstellungen (Site-URL, Redirects, Registrierung), dieselben
Free-Tier-Grenzen. Eine Änderung an Auth wirkt auf beide Apps.

## Projektstruktur

```
aspira/
├── frontend/   # Vue-App (Stellen, Verlauf, Agentur-Bereich, PWA)
└── supabase/   # Schema, Migrationen, Sicherung
```

## Lokale Entwicklung

Voraussetzungen: Node 24+ und ein Supabase-Projekt.

```bash
cd frontend
cp .env.local.example .env.local   # Werte eintragen
npm install
npm run dev                        # http://localhost:5173
```

Die benötigten Umgebungsvariablen stehen in `frontend/.env.local.example`.

## Tests

```bash
cd frontend && npm test    # Vitest
```

## Deployment

- **Frontend → Vercel:** Root Directory `aspira/frontend`, Env-Variablen `VITE_SUPABASE_URL` und
  `VITE_SUPABASE_ANON_KEY`. Deployt automatisch bei einem Push auf `main`.

---

Aspira ist Teil des Monorepos [`claude-lab`](../README.md).
