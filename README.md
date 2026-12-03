# claude-lab

![CI](https://github.com/lounac/claude-lab/actions/workflows/ci.yml/badge.svg)

Persönliche Projekt-Sammlung (Monorepo). Jede App liegt in einem eigenen Unterordner, ist eigenständig
(eigene `package.json`) und wird separat deployt.

## Apps

| Ordner | Beschreibung | Stack |
|---|---|---|
| [`aspira/`](./aspira) | **Begleiter für Bewerbung & Karriere** – Stellen-/Bewerbungsverwaltung, Verlauf je Stelle, Arbeitsagentur-Bereich. _Hauptprojekt, siehe [aspira/README.md](./aspira/README.md)._ | Vue 3 + Supabase |
| [`trainer-app/`](./trainer-app) | Interview-Trainer (PWA): Firmenwissen-Briefing + Quiz. _Früher Prototyp und Lernprojekt – bewusst eingestellt, um die Arbeit auf das Hauptprojekt Aspira zu konzentrieren._ | React + TS + Claude API |

## Aufbau

```
claude-lab/
├── aspira/         # frontend/ (Vue) + supabase/ (Schema)
└── trainer-app/    # Interview-Trainer (Vite + React, PWA)
```

Die CI (GitHub Actions) testet und baut Aspira bei jedem Push auf `main`.
