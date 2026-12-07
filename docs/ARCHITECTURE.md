# Architecture

```
┌──────────────── Web / Desktop (Electron) / Mobile (Capacitor) ────────────────┐
│ React 19 PWA                                                                   │
│  data/controls.js ──► lib/compliance.js (score, deadlines, gaps)               │
│  lib/store.js: localStorage (workspace) + IndexedDB (evidence files)           │
│  lib/assistant.js: offline knowledge base ─┐  optional: user's own AI key      │
│                                            └─► api.anthropic.com / openai.com  │
└───────────────┬────────────────────────────────────────────────────────────────┘
                │ optional team sync (X-API-Key, HTTPS)
        ┌───────▼────────┐
        │ Spring Boot API │  /api/workspace, /api/summary, /api/controls
        │ (or Node mock)  │  JSON file store → swap for RDS/DynamoDB
        └─────────────────┘
```

- **Offline first.** Everything works without a server. Each change is saved locally and, if a server is configured, pushed after 0.8 s.
- **One source of truth for rules.** `compliance.js` is shared by the web app, the Node API and the tests. The Java `ComplianceService` mirrors it, and CI keeps `controls.json` in sync.
- **No device permissions.** The desktop shell denies camera, microphone and location requests; the app never needs them.
- **No CJI.** The data model holds dates, statuses, names of staff with access and file names, not criminal justice information.
