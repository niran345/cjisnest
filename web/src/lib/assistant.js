// "Ask CJISNest" assistant.
// 1) Offline mode (default): answers from a built-in knowledge base plus the live workspace.
//    Nothing leaves the device.
// 2) Optional AI mode: if the agency adds its own OpenAI or Anthropic API key in Settings,
//    questions are sent to that provider with a short compliance SUMMARY (score, gap and
//    deadline titles). Raw evidence files and staff records are never sent.
import { CONTROLS, FAMILIES, STATUS_LABEL, POLICY_VERSION } from "../data/controls.js";
import { score, grade, overdue, dueSoon, gaps, peopleStats, statusCounts, evidenceCoverage } from "./compliance.js";

const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9\- ]+/g, " ").replace(/\s+/g, " ").trim();
const STOP = new Set("a an the is are was do does i my we our to of for in on and or how what which who when where why can should with me you it this that be have has any".split(" "));
const words = (s) => norm(s).split(" ").filter((w) => w && !STOP.has(w));

const list = (items, n = 6) => items.slice(0, n).map((x) => `• ${x}`).join("\n") + (items.length > n ? `\n…and ${items.length - n} more.` : "");
const famName = (code) => FAMILIES.find((f) => f.code === code)?.name || code;

function controlCard(c, ws) {
  const st = ws.controls?.[c.id] || { status: "not_started" };
  const ev = (st.evidence || []).length;
  return `**${c.id} – ${c.title}** (${famName(c.fam)}, ${c.pri} priority)\n${c.sum}\n\nStatus: ${STATUS_LABEL[st.status]}${st.owner ? ` · Owner: ${st.owner}` : ""}${st.due ? ` · Target: ${st.due}` : ""} · Evidence files: ${ev}\nEvidence idea: ${c.tip || "policy, screenshot or report"}${c.every ? `\nReview every ${c.every} days.` : ""}`;
}

export function findControls(q, n = 3) {
  const m = String(q).toUpperCase().match(/\b([A-Z]{2})[- ]?(\d{1,2}|NET|CLOUD|VS|POL)\b/);
  if (m) {
    const hit = CONTROLS.find((c) => c.id === `${m[1]}-${m[2]}`);
    if (hit) return [hit];
  }
  const q2 = words(q);
  if (!q2.length) return [];
  return CONTROLS.map((c) => {
    const hay = norm(`${c.id} ${c.title} ${c.sum} ${famName(c.fam)} ${c.tip}`);
    const title = norm(c.title);
    let s = 0;
    for (const w of q2) {
      if (w.length < 3) continue;
      if (title.includes(w)) s += 3; else if (hay.includes(w)) s += 1;
    }
    return { c, s };
  }).filter((x) => x.s >= 3).sort((a, b) => b.s - a.s).slice(0, n).map((x) => x.c);
}

// Knowledge base. keys = trigger words/phrases; a = answer (string or function of ws, today)
export const KB = [
  { id: "hello", keys: ["hello", "hi", "hey", "help", "what can you do", "start"], a: () =>
    "Hi! I'm the CJISNest assistant. Ask me things like:\n• \"What is my readiness score?\"\n• \"What's overdue?\"\n• \"What should we fix first?\"\n• \"Explain IA-2\" or \"What do auditors want for media disposal?\"\n• \"How do I create the audit pack?\"\n• \"How do I install on iPhone?\"" },
  { id: "score", keys: ["score", "readiness", "ready", "how are we doing", "status", "progress", "compliant"], a: (ws) => {
    const s = score(ws), g = grade(s), n = statusCounts(ws);
    return `Your readiness score is **${s}%** (${g.label}).\n${n.implemented} implemented · ${n.in_progress} in progress · ${n.not_started} not started · ${n.na} not applicable.\nEvidence attached for ${evidenceCoverage(ws)}% of implemented controls.\n\nThe score weights high-priority controls 3×, medium 2×, low 1×, and counts "in progress" as half.`; } },
  { id: "overdue", keys: ["overdue", "late", "missed", "past due", "behind"], a: (ws, t) => {
    const o = overdue(ws, t);
    return o.length ? `You have **${o.length} overdue item(s)**:\n${list(o.map((d) => `${d.title} (due ${d.due})`))}\n\nOpen the **Calendar** tab to work through them.` : "Nothing is overdue. 🎉"; } },
  { id: "soon", keys: ["due soon", "upcoming", "deadline", "deadlines", "this month", "next 30", "calendar", "schedule"], a: (ws, t) => {
    const s = dueSoon(ws, t, 30);
    return s.length ? `**${s.length} item(s) due in the next 30 days:**\n${list(s.map((d) => `${d.title}: ${d.due} (${d.days} days)`))}` : "Nothing is due in the next 30 days."; } },
  { id: "fix", keys: ["fix first", "priority", "priorities", "gaps", "gap", "missing", "what next", "start with", "focus", "poam", "poa m", "plan of action"], a: (ws) => {
    const g = gaps(ws).filter((c) => c.pri === "high");
    return g.length ? `Start with these **high-priority gaps** (${g.length} total):\n${list(g.map((c) => `${c.id} ${c.title}: ${STATUS_LABEL[c.state.status]}`), 8)}\n\nSet an owner and target date on each so it shows in your POA&M.` : "No high-priority gaps left. Look at medium-priority items in the **Controls** tab."; } },
  { id: "people", keys: ["training", "trained", "staff", "personnel", "people", "fingerprint", "background", "mfa enrolled", "roster"], a: (ws, t) => {
    const p = peopleStats(ws, t);
    return `People with CJI access: **${p.total}**\n• Training current: ${p.trainedOk}/${p.total}\n• Fingerprint check on file: ${p.fingerprint}/${p.total}\n• MFA enrolled: ${p.mfa}/${p.total}\n\nSecurity awareness training is needed before access and at least once a year. Track each person in the **People** tab.`; } },
  { id: "audit", keys: ["audit pack", "report", "pdf", "print", "export report", "auditor", "evidence pack", "binder"], a: () =>
    "Open **Audit Pack** → check the agency details → click **🖨 Print / Save as PDF**. It includes the readiness score, every control with status, owner and evidence list, the POA&M, training roster, scan history, incidents and vendors. Choose \"Save as PDF\" in the print dialog." },
  { id: "auditwhen", keys: ["when is the audit", "audit date", "triennial", "next audit"], a: (ws, t) => ws.agency?.auditDate ? `Your next audit is set for **${ws.agency.auditDate}**. Change it in **Settings**.` : "No audit date is set. Add it in **Settings** so it appears on your dashboard and calendar." },
  { id: "evidence", keys: ["evidence", "upload", "attach", "file", "screenshot", "document"], a: () =>
    "Open a control in **Controls** → **Attach evidence**. Files stay on this device (browser storage) unless you connect your own server. Good evidence: policies, signed forms, configuration screenshots, scan reports and training exports.\n\n⚠️ Never upload actual CJI (criminal history, NCIC returns, case data) as evidence. Upload proof of controls only." },
  { id: "privacy", keys: ["where is data", "stored", "privacy", "secure", "cloud", "leave device", "sent", "cji in app", "safe"], a: () =>
    "CJISNest stores your compliance workspace **on this device** (browser storage) by default. Nothing is sent anywhere unless you (1) connect your own CJISNest server in Settings, or (2) add an AI key. Then only a short summary of scores, gaps and deadlines goes to that provider. CJISNest is built to track compliance, **not** to store CJI." },
  { id: "install", keys: ["install", "iphone", "ipad", "android", "windows", "mac", "linux", "desktop", "mobile", "apk", "exe", "dmg"], a: () =>
    "**Install CJISNest**\n• Windows: run CJISNest-Setup.exe (one click)\n• Mac: open CJISNest.dmg → drag to Applications\n• Linux: double-click the .AppImage (or install the .deb)\n• Android: open CJISNest.apk\n• iPhone/iPad: open the web link in Safari → Share → Add to Home Screen\n• Any laptop in Chrome/Edge: click **⬇ Install app** in the header" },
  { id: "backup", keys: ["backup", "restore", "import", "json", "move", "transfer", "another computer", "reset", "demo data"], a: () =>
    "In **Settings**: **Export backup** downloads your whole workspace as a .json file. **Import backup** restores it on another device. **Start fresh** clears the demo data and starts an empty workspace for your agency." },
  { id: "server", keys: ["server", "api", "backend", "multi user", "team", "share with", "spring", "sync", "aws"], a: () =>
    "For a shared team workspace, run the included **Spring Boot API** (Java 21, Docker-ready) on your own server or AWS (GovCloud recommended), then add its URL and API key in **Settings → Server sync**. The included `docs/AWS-DEPLOY.md` explains the setup, or buy the AWS deployment add-on and we'll do it for you." },
  { id: "ai", keys: ["ai", "openai", "chatgpt", "claude", "anthropic", "api key", "smarter"], a: () =>
    "You can make me smarter by adding your own **OpenAI** or **Anthropic** API key in **Settings → AI assistant**. Without a key I answer offline from my built-in knowledge base. With a key, only a short compliance summary (score, gap and deadline titles) goes with your question, never evidence files or staff details." },
  { id: "support", keys: ["support", "contact", "bug", "problem", "issue", "lifetime", "refund", "seller"], a: () =>
    "CJISNest comes with **lifetime support**. Reply to your Gumroad purchase receipt, or message the seller on Gumroad, and include your app version (shown in Settings) plus a screenshot." },
  { id: "official", keys: ["official", "fbi approved", "certified", "guarantee", "legal", "disclaimer", "pass audit"], a: () =>
    `CJISNest is an independent planning tool. It is **not** made, approved or certified by the FBI. Using it doesn't guarantee you'll pass an audit. Its checklist paraphrases the control families of ${POLICY_VERSION}. Always confirm requirements against the official policy and your state CSA's guidance.` },
  { id: "laso", keys: ["laso", "csa", "iso", "who is responsible", "security officer"], a: () =>
    "The **LASO** (Local Agency Security Officer) coordinates CJIS security at your agency. The **CSA** (CJIS Systems Agency) is the state-level agency that manages CJIS access and audits local agencies, and its **ISO** is your contact for incidents and policy questions. Record your LASO in Settings." },
  { id: "mfa", keys: ["mfa", "multi factor", "two factor", "2fa", "authenticator"], a: (ws) => controlCard(CONTROLS.find((c) => c.id === "IA-2"), ws) },
  { id: "scan", keys: ["vulnerability scan", "scan", "scans", "nessus", "quarterly"], a: (ws) => controlCard(CONTROLS.find((c) => c.id === "SI-VS"), ws) + "\n\nLog each scan in the **Calendar** tab. The next one is due 90 days after the last." },
  { id: "vendor", keys: ["vendor", "contractor", "addendum", "security addendum", "supplier"], a: (ws) => {
    const miss = (ws.vendors || []).filter((v) => !v.addendum).map((v) => v.name);
    return controlCard(CONTROLS.find((c) => c.id === "AG-2"), ws) + (miss.length ? `\n\n⚠️ Addendum missing for: ${miss.join(", ")}` : ""); } },
  { id: "incident", keys: ["incident", "breach", "lost laptop", "stolen", "phishing", "report incident"], a: (ws) => {
    const open = (ws.incidents || []).filter((i) => i.status !== "Closed");
    return controlCard(CONTROLS.find((c) => c.id === "IR-4"), ws) + `\n\nOpen incidents: ${open.length}. Log them in the **Incidents** tab and tick "Reported to CSA" once reported.`; } },
];

export function answerOffline(question, ws, today) {
  const q = norm(question);
  if (!q) return KB[0].a(ws, today);
  // Direct control reference (e.g. "AC-2", "explain ia 5") wins.
  const direct = String(question).toUpperCase().match(/\b([A-Z]{2})[- ]?(\d{1,2}|NET|CLOUD|VS|POL)\b/);
  if (direct) {
    const hit = findControls(question, 1)[0];
    if (hit) return controlCard(hit, ws);
  }
  let best = null, bestScore = 0;
  for (const e of KB) {
    let s = 0;
    for (const k of e.keys) {
      if (k.includes(" ") ? q.includes(k) : q.split(" ").includes(k)) s += k.includes(" ") ? 3 : 2;
    }
    if (s > bestScore) { best = e; bestScore = s; }
  }
  const ctrls = findControls(question, 3);
  if (best && bestScore >= 2 && !(ctrls.length && bestScore <= 2 && best.id === "hello")) return best.a(ws, today);
  if (ctrls.length === 1) return controlCard(ctrls[0], ws);
  if (ctrls.length) return `These controls look related:\n\n${ctrls.map((c) => controlCard(c, ws)).join("\n\n")}`;
  return "I'm not sure about that one. Try asking about your **score**, **overdue items**, a control ID like **AC-2**, a topic like **media disposal** or **MFA**, or how to **install** or create the **audit pack**.\n\nFor anything else, contact lifetime support by replying to your Gumroad receipt.";
}

export function contextSummary(ws, today) {
  const s = score(ws);
  // Person names are never sent to an AI provider: training/fingerprint items become counts.
  const od = overdue(ws, today);
  const personal = od.filter((d) => d.kind === "training" || d.kind === "fingerprint");
  const o = od.filter((d) => !personal.includes(d)).slice(0, 10).map((d) => `${d.title} (due ${d.due})`);
  if (personal.length) o.push(`${personal.filter((d) => d.kind === "training").length} staff training item(s) and ${personal.filter((d) => d.kind === "fingerprint").length} fingerprint check(s) overdue`);
  const g = gaps(ws).slice(0, 12).map((c) => `${c.id} ${c.title} [${c.pri}, ${STATUS_LABEL[c.state.status]}]`);
  const p = peopleStats(ws, today);
  return `Agency: ${ws.agency?.name || "unknown"}. Readiness score: ${s}% (${grade(s).label}). Next audit: ${ws.agency?.auditDate || "not set"}.
People: ${p.total} with access; training current ${p.trainedOk}; fingerprint on file ${p.fingerprint}; MFA ${p.mfa}.
Overdue: ${o.join("; ") || "none"}.
Top open gaps: ${g.join("; ") || "none"}.`;
}

const SYSTEM = `You are "Ask CJISNest", the assistant inside CJISNest, a CJIS Security Policy compliance readiness tracker used by small US law enforcement agencies.
Answer briefly and practically in plain English. Use the agency summary when relevant. The app's tabs are: Dashboard, Controls, People, Calendar, Incidents, Vendors, Audit Pack, Settings.
Be accurate: the current policy is ${POLICY_VERSION}. If you are not sure of an exact requirement (numbers, timeframes), say so and tell the user to confirm in the official CJISSECPOL or with their state CSA ISO.
Never ask for or accept criminal justice information (CJI). You are not legal advice and are not affiliated with the FBI.`;

export async function answerAI({ provider, key, model, question, ws, today, history = [] }) {
  const sys = `${SYSTEM}\n\nAgency summary:\n${contextSummary(ws, today)}`;
  const msgs = [...history.slice(-6).map((m) => ({ role: m.role === "user" ? "user" : "assistant", content: m.text })), { role: "user", content: question }];
  if (provider === "anthropic") {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
      body: JSON.stringify({ model: model || "claude-haiku-5-5", max_tokens: 800, system: sys, messages: msgs }),
    });
    if (!r.ok) throw new Error(`Anthropic API error ${r.status}`);
    const d = await r.json();
    return (d.content || []).map((b) => b.text || "").join("").trim();
  }
  const r = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({ model: model || "gpt-4.1-mini", messages: [{ role: "system", content: sys }, ...msgs] }),
  });
  if (!r.ok) throw new Error(`OpenAI API error ${r.status}`);
  const d = await r.json();
  return d.choices?.[0]?.message?.content?.trim() || "";
}
