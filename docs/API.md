# CJISNest REST API

Same contract in `backend/` (Spring Boot) and `mock-api/` (Node). All endpoints except `/api/health` require the header `X-API-Key: <CJISNEST_API_KEY>` when a key is configured.

| Method | Path | Description |
|---|---|---|
| GET | `/api/health` | `{ "status": "UP", "app": "CJISNest" }` |
| GET | `/api/controls` | The checklist: `{ policy, families[], controls[] }` |
| GET | `/api/workspace` | The agency workspace JSON (404 if none yet) |
| PUT | `/api/workspace` | Save the whole workspace. Body must contain `agency` and `controls` objects. Returns `{ ok, savedAt, score }` |
| GET | `/api/summary` | `{ agency, score, grade, counts, overdue, auditDate }`, handy for dashboards or a weekly email |

## Workspace shape
```json
{
  "version": 1,
  "agency":   { "name": "", "ori": "", "state": "", "laso": "", "auditDate": "YYYY-MM-DD" },
  "controls": { "IA-2": { "status": "implemented", "owner": "", "due": "", "reviewed": "", "note": "", "evidence": [{ "id": "", "name": "", "size": 0, "added": "" }] } },
  "people":   [{ "id": "", "name": "", "role": "", "active": true, "start": "", "trained": "", "fingerprint": "", "mfa": true }],
  "scans":    [{ "id": "", "date": "", "tool": "", "critical": 0, "high": 0, "fixed": false }],
  "incidents":[{ "id": "", "date": "", "title": "", "severity": "Low", "status": "Open", "reportedToCSA": false, "actions": "" }],
  "vendors":  [{ "id": "", "name": "", "service": "", "addendum": true, "reviewed": "" }],
  "activity": [{ "at": "", "text": "" }]
}
```
Status values: `not_started`, `in_progress`, `implemented`, `na`. Evidence file *contents* stay on each device; only file names and sizes are synced.
