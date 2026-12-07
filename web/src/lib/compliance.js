// Pure compliance logic: scoring, deadlines and gap lists. No browser APIs, so it is
// shared by the web app, the Node mock API and the unit tests.
import { CONTROLS, FAMILIES, PRI_WEIGHT } from "../data/controls.js";

export const DAY = 86400000;
// Dates are plain "YYYY-MM-DD" strings handled in UTC, so results never shift with the time zone.
export const toDate = (s) => (s ? new Date(String(s).length === 10 ? `${s}T00:00:00Z` : s) : null);
export const iso = (d) => new Date(d).toISOString().slice(0, 10);
export const addDays = (s, n) => iso(toDate(s).getTime() + n * DAY);
export const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / DAY);

export const SCAN_EVERY = 90;      // quarterly vulnerability scans
export const TRAINING_EVERY = 365; // annual security awareness training

const ctrlState = (ws, id) => ws.controls?.[id] || { status: "not_started" };

/** Weighted readiness score 0-100. Not-applicable controls are excluded. In progress counts half. */
export function score(ws, list = CONTROLS) {
  let have = 0, max = 0;
  for (const c of list) {
    const s = ctrlState(ws, c.id).status;
    if (s === "na") continue;
    const w = PRI_WEIGHT[c.pri] || 1;
    max += w;
    if (s === "implemented") have += w;
    else if (s === "in_progress") have += w / 2;
  }
  return max ? Math.round((have / max) * 100) : 100;
}

export function familyScores(ws) {
  return FAMILIES.map((f) => {
    const list = CONTROLS.filter((c) => c.fam === f.code);
    const counts = { not_started: 0, in_progress: 0, implemented: 0, na: 0 };
    list.forEach((c) => counts[ctrlState(ws, c.id).status]++);
    return { ...f, total: list.length, counts, score: score(ws, list) };
  });
}

export function statusCounts(ws) {
  const counts = { not_started: 0, in_progress: 0, implemented: 0, na: 0 };
  CONTROLS.forEach((c) => counts[ctrlState(ws, c.id).status]++);
  return counts;
}

export function grade(s) {
  if (s >= 90) return { label: "Audit ready", tone: "ok" };
  if (s >= 70) return { label: "Nearly ready", tone: "warn" };
  if (s >= 40) return { label: "Gaps to close", tone: "warn" };
  return { label: "High risk", tone: "bad" };
}

/** Every dated obligation, sorted by due date. kind: control | training | scan | fingerprint | vendor | poam */
export function deadlines(ws, today) {
  const out = [];
  const push = (kind, title, due, ref, detail = "") => out.push({ kind, title, due, ref, detail, days: daysBetween(today, due) });

  for (const c of CONTROLS) {
    const st = ctrlState(ws, c.id);
    if (st.status === "na") continue;
    if (c.every && st.reviewed) push("control", `${c.id} review: ${c.title}`, addDays(st.reviewed, c.every), c.id, `every ${c.every} days`);
    if (st.due && st.status !== "implemented") push("poam", `${c.id} target: ${c.title}`, st.due, c.id, st.owner ? `owner: ${st.owner}` : "");
  }
  for (const p of ws.people || []) {
    if (!p.active) continue;
    if (p.trained) push("training", `Security awareness training: ${p.name}`, addDays(p.trained, TRAINING_EVERY), p.id, p.role);
    else push("training", `Initial training not recorded: ${p.name}`, p.start || today, p.id, p.role);
    if (!p.fingerprint) push("fingerprint", `Fingerprint check not recorded: ${p.name}`, p.start || today, p.id);
  }
  const lastScan = (ws.scans || []).map((s) => s.date).sort().pop();
  push("scan", "Quarterly vulnerability scan", lastScan ? addDays(lastScan, SCAN_EVERY) : today, "scan", lastScan ? `last scan ${lastScan}` : "no scan recorded");
  for (const v of ws.vendors || []) {
    if (!v.addendum) push("vendor", `CJIS Security Addendum missing: ${v.name}`, today, v.id);
    else if (v.reviewed) push("vendor", `Vendor review: ${v.name}`, addDays(v.reviewed, 365), v.id);
  }
  if (ws.agency?.auditDate) push("audit", "CSA / FBI audit", ws.agency.auditDate, "audit");
  return out.sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0));
}

export const overdue = (ws, today) => deadlines(ws, today).filter((d) => d.days < 0);
export const dueSoon = (ws, today, within = 30) => deadlines(ws, today).filter((d) => d.days >= 0 && d.days <= within);

/** Open gaps for the POA&M: everything not implemented / not N/A, high priority first. */
export function gaps(ws) {
  const order = { high: 0, med: 1, low: 2 };
  return CONTROLS.filter((c) => !["implemented", "na"].includes(ctrlState(ws, c.id).status))
    .map((c) => ({ ...c, state: ctrlState(ws, c.id) }))
    .sort((a, b) => order[a.pri] - order[b.pri] || a.id.localeCompare(b.id));
}

export function peopleStats(ws, today) {
  const act = (ws.people || []).filter((p) => p.active);
  const trainedOk = act.filter((p) => p.trained && daysBetween(today, addDays(p.trained, TRAINING_EVERY)) >= 0).length;
  return {
    total: act.length,
    trainedOk,
    fingerprint: act.filter((p) => p.fingerprint).length,
    mfa: act.filter((p) => p.mfa).length,
  };
}

/** Evidence coverage: share of implemented controls with at least one evidence item. */
export function evidenceCoverage(ws) {
  const impl = CONTROLS.filter((c) => ctrlState(ws, c.id).status === "implemented");
  if (!impl.length) return 0;
  return Math.round((impl.filter((c) => (ctrlState(ws, c.id).evidence || []).length).length / impl.length) * 100);
}
