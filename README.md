# CJISNest — CJIS Security Policy Compliance Readiness Tracker

CJISNest helps **small and mid-size US law enforcement agencies, 911 centers, courts and their IT vendors** get ready for CJIS Security Policy audits. It is a complete white-label app with full source code. One codebase runs on **Windows, macOS, Linux, Android, iPhone/iPad and any web browser**.

It tracks **86 controls in 20 families**, organised the way the modernized **FBI CJIS Security Policy (CJISSECPOL v6.1, June 2026)** is organised. It also covers evidence, staff training and screening, quarterly vulnerability scans, incidents, vendors (CJIS Security Addendum), a compliance calendar, and a one-click **audit pack PDF**. The built-in **Ask CJISNest** assistant works offline.

> **Important:** CJISNest is an independent planning tool. It is **not** made, approved or certified by the FBI, and using it does not guarantee an audit result. The checklist **paraphrases** the policy so teams can organise their work. Always confirm each requirement against the official CJISSECPOL and your state CJIS Systems Agency (CSA). CJISNest tracks *compliance*: **do not store criminal justice information (CJI) in it.**

---

## ⚡ One-click install (end users)

| Device | How to install |
|---|---|
| **Windows 10/11** | Run `CJISNest-Setup-1.0.0.exe` (one-click, per-user, adds Start-menu and desktop shortcuts) |
| **macOS** (Intel & Apple Silicon) | Open `CJISNest-1.0.0.dmg` → drag to Applications |
| **Linux** | Double-click `CJISNest-1.0.0.AppImage` (or install the `.deb`) |
| **Android 7+** | Open `CJISNest.apk` → Install |
| **iPhone / iPad** | Open the hosted web link in Safari → **Share → Add to Home Screen** |
| **Any laptop** (Chrome / Edge) | Open the hosted web link → click **⬇ Install app** in the header |

Unsigned installers show a one-time warning: on Windows click **More info → Run anyway**; on a Mac **right-click → Open** the first time. Add signing certificates to remove these (see `docs/INSTALLERS.md`).

## 🚀 Build your own installers (3 steps)

1. Create a **private** GitHub repo and push this folder to it.
2. Optional, for a hosted web link: **Settings → Pages → Source → GitHub Actions**.
3. Tag a release:
   ```bash
   git tag v1.0.0 && git push origin v1.0.0
   ```
   About 15 minutes later, **Releases** has the `.exe`, `.dmg`, `.AppImage`, `.deb` and `.apk`.

**No build tools at all?** `prebuilt/web/` is a ready-to-host copy. Upload it to any static host (S3 + CloudFront, Netlify, IIS, Nginx) and it works.

## ✨ Features

**Dashboard**
- Weighted **readiness score** (high-priority controls count 3×, medium 2×, low 1×, in-progress counts half) with a grade: High risk → Gaps to close → Nearly ready → Audit ready
- **Days to audit** countdown, overdue and due-soon lists, KPIs (training current, MFA, fingerprints, evidence coverage)
- Family-by-family bars, weakest first

**Controls (86 controls · 20 families)**
- Agreements & Formal Audits, Awareness & Training, Incident Response, Audit & Accountability, Access Control, Identification & Authentication (MFA), Configuration Management, Media Protection, Physical & Environmental, System & Communications Protection, Personnel Security, Mobile Devices, System & Services Acquisition, System & Information Integrity, Maintenance, Planning, Contingency Planning, Risk Assessment, Assessment/Authorization & Monitoring, **Supply Chain Risk Management**
- Status (Not started / In progress / Implemented / N/A), owner, target date (POA&M), last-reviewed date with automatic review cycles, implementation notes
- **Evidence files** attached per control (stored on the device), with an evidence idea for each control
- Search and filter by family, status and priority

**People** – everyone with unescorted access: training role, annual security-awareness training due dates, fingerprint-based background check date, MFA enrollment

**Calendar** – every dated obligation in one place (control reviews, POA&M targets, training, fingerprints, quarterly vulnerability scans, vendor reviews, the audit itself), plus a **scan log** (critical/high findings, remediated)

**Incidents** – security incident log with severity, status, actions and a "reported to CSA" flag

**Vendors** – contractors and services with CJIS Security Addendum status and yearly risk review

**Audit Pack** – printable **readiness report / PDF**: summary, family scores, POA&M, every control with status, review date, evidence and notes, personnel roster, scans, incidents, vendors and signature lines

**💬 Ask CJISNest assistant**
- **Offline by default**: answers questions about your score, overdue items, priorities, any control (e.g. "Explain IA-2", "media disposal"), training, installing, backups and data privacy, from a built-in knowledge base plus your live data. Nothing leaves the device.
- **Optional AI mode**: add your own **Anthropic (Claude)** or **OpenAI** key in Settings for free-form answers. Only a short summary (score, gap and deadline titles) is sent, never evidence files or staff records.

**Platform**
- Works fully offline; data stays on the device by default (browser storage + IndexedDB for files)
- **Export/import backups** (JSON), "Start fresh" and demo-data reset
- Optional **team server sync** with the included **Spring Boot 3 (Java 21) API**, protected by an API key
- Light and dark mode, responsive from 360 px phones to 4K screens, print-optimised report
- React 19 + Vite PWA · Spring Boot 3 REST API · zero-dependency Node API · Electron desktop · Capacitor Android/iOS · Docker · GitHub Actions CI

## 🧑‍💻 Run it locally (developers)

```bash
cd web && npm install && npm run dev          # http://localhost:5173 (demo agency, no server needed)
```
Team server (optional):
```bash
docker compose up -d                          # web :8080 + Spring Boot API :8081
# or
CJISNEST_API_KEY=change-me node mock-api/server.js
cd backend && CJISNEST_API_KEY=change-me mvn spring-boot:run
```
Then in the app: **Settings → Server sync** → URL `http://localhost:8081` and your API key. You can also preset the URL in `web/public/config.js` after deploying.

## ✅ Tests & CI

```bash
cd web && npm test            # scoring, deadlines, catalog integrity, assistant answers
cd mock-api && npm test       # every REST endpoint + API key
cd backend && mvn verify      # Spring MockMvc API tests
```
`.github/workflows/ci.yml` runs all three on every push. `release.yml` builds every installer on each push to `main` (as artifacts) and publishes them on `v*` tags.

## 📁 Project layout

```
web/                  React PWA
  src/data/controls.js   the 86-control checklist (edit to add state-specific items)
  src/lib/               scoring & deadlines, demo agency, storage, assistant
  src/views/             Dashboard, Controls, People/Calendar/Incidents/Vendors, Audit Pack, Settings, Chat
  public/config.js       runtime server URL
backend/              Spring Boot 3 API (Java 21) + Dockerfile
mock-api/             zero-dependency Node API with the same contract
apps/desktop/         Electron → .exe / .dmg / .AppImage / .deb
apps/mobile/          Capacitor → Android APK / iOS
prebuilt/web/         ready-to-host build
docs/                 API, architecture, AWS deploy, installers, security notes, privacy template
```

## 🏛️ Customise

- **Your state's extra requirements:** add items to `web/src/data/controls.js` (and regenerate `backend/src/main/resources/controls.json` with `node scripts/export-controls.mjs`).
- **Branding:** colours are CSS variables at the top of `web/src/styles.css`; icons are in `web/public/`.
- **Policy updates:** when the FBI publishes a new CJISSECPOL version, update the summaries and `POLICY_VERSION`.

## 📜 Licence and support

Commercial licence: see `LICENSE.md`. **Lifetime support** is included: reply to your Gumroad receipt with your question.
