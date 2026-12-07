import React from "react";
import { CONTROLS, FAMILIES, STATUS_LABEL, POLICY_VERSION } from "../data/controls.js";
import { score, grade, familyScores, statusCounts, gaps, peopleStats, evidenceCoverage, addDays, TRAINING_EVERY } from "../lib/compliance.js";
import { Bar } from "../ui.jsx";

export default function AuditPack({ ws, today }) {
  const s = score(ws), g = grade(s), n = statusCounts(ws), p = peopleStats(ws, today);
  const st = (id) => ws.controls[id] || { status: "not_started" };
  return (
    <div className="audit">
      <div className="noprint card row gap between">
        <div><h3>🖨 Audit pack</h3><p className="muted small">A complete self-assessment report for your LASO, chief or auditors. Click Print and choose <b>Save as PDF</b>.</p></div>
        <button className="btn primary" onClick={() => window.print()}>🖨 Print / Save as PDF</button>
      </div>

      <article className="paper">
        <header className="paper-head">
          <div><h1>CJIS Security Policy Readiness Report</h1><p>{ws.agency?.name || "Agency"}{ws.agency?.ori ? ` · ORI ${ws.agency.ori}` : ""}{ws.agency?.state ? ` · ${ws.agency.state}` : ""}</p></div>
          <div className="paper-score"><b>{s}%</b><span>{g.label}</span></div>
        </header>
        <p className="small">Prepared {today} with CJISNest · LASO: {ws.agency?.laso || "—"} · Next audit: {ws.agency?.auditDate || "—"} · Reference: {POLICY_VERSION}</p>
        <p className="small muted">Self-assessment only. CJISNest is not affiliated with or endorsed by the FBI. Control summaries are paraphrased; the official CJISSECPOL governs.</p>

        <h2>1. Summary</h2>
        <table className="ptable"><tbody>
          <tr><td>Implemented</td><td>{n.implemented}</td><td>In progress</td><td>{n.in_progress}</td></tr>
          <tr><td>Not started</td><td>{n.not_started}</td><td>Not applicable</td><td>{n.na}</td></tr>
          <tr><td>Evidence coverage</td><td>{evidenceCoverage(ws)}%</td><td>People with access</td><td>{p.total}</td></tr>
          <tr><td>Training current</td><td>{p.trainedOk}/{p.total}</td><td>MFA / fingerprint</td><td>{p.mfa}/{p.total} · {p.fingerprint}/{p.total}</td></tr>
        </tbody></table>
        <div className="pfams">{familyScores(ws).map((f) => <div key={f.code} className="pfam"><span>{f.name}</span><Bar value={f.score} /><b>{f.score}%</b></div>)}</div>

        <h2>2. Plan of action & milestones (open gaps)</h2>
        <table className="ptable"><thead><tr><th>ID</th><th>Control</th><th>Priority</th><th>Status</th><th>Owner</th><th>Target</th></tr></thead>
          <tbody>{gaps(ws).map((c) => <tr key={c.id}><td>{c.id}</td><td>{c.title}</td><td>{c.pri}</td><td>{STATUS_LABEL[c.state.status]}</td><td>{c.state.owner || "—"}</td><td>{c.state.due || "—"}</td></tr>)}</tbody></table>

        <h2>3. Control status & evidence</h2>
        {FAMILIES.map((f) => (
          <div key={f.code} className="pblock">
            <h3>{f.name}</h3>
            <table className="ptable"><thead><tr><th>ID</th><th>Control</th><th>Status</th><th>Reviewed</th><th>Evidence / notes</th></tr></thead>
              <tbody>{CONTROLS.filter((c) => c.fam === f.code).map((c) => { const x = st(c.id); return (
                <tr key={c.id}><td>{c.id}</td><td>{c.title}</td><td>{STATUS_LABEL[x.status]}</td><td>{x.reviewed || "—"}</td>
                  <td>{(x.evidence || []).map((e) => e.name).join("; ") || "—"}{x.note ? <div className="muted">{x.note}</div> : null}</td></tr>); })}</tbody></table>
          </div>
        ))}

        <h2>4. Personnel, training & screening</h2>
        <table className="ptable"><thead><tr><th>Name</th><th>Role</th><th>Last training</th><th>Next due</th><th>Fingerprint</th><th>MFA</th></tr></thead>
          <tbody>{(ws.people || []).filter((x) => x.active).map((x) => <tr key={x.id}><td>{x.name}</td><td>{x.role}</td><td>{x.trained || "—"}</td><td>{x.trained ? addDays(x.trained, TRAINING_EVERY) : "—"}</td><td>{x.fingerprint || "missing"}</td><td>{x.mfa ? "Yes" : "No"}</td></tr>)}</tbody></table>

        <h2>5. Vulnerability scans</h2>
        <table className="ptable"><thead><tr><th>Date</th><th>Tool</th><th>Critical</th><th>High</th><th>Remediated</th></tr></thead>
          <tbody>{[...(ws.scans || [])].sort((a, b) => (a.date < b.date ? 1 : -1)).map((x) => <tr key={x.id}><td>{x.date}</td><td>{x.tool}</td><td>{x.critical}</td><td>{x.high}</td><td>{x.fixed ? "Yes" : "No"}</td></tr>)}</tbody></table>

        <h2>6. Incidents</h2>
        <table className="ptable"><thead><tr><th>Date</th><th>ID</th><th>Summary</th><th>Severity</th><th>Status</th><th>Reported to CSA</th></tr></thead>
          <tbody>{(ws.incidents || []).map((x) => <tr key={x.id}><td>{x.date}</td><td>{x.id}</td><td>{x.title}</td><td>{x.severity}</td><td>{x.status}</td><td>{x.reportedToCSA ? "Yes" : "No"}</td></tr>)}</tbody></table>

        <h2>7. Vendors & contractors</h2>
        <table className="ptable"><thead><tr><th>Vendor</th><th>Service</th><th>Security Addendum</th><th>Last review</th></tr></thead>
          <tbody>{(ws.vendors || []).map((x) => <tr key={x.id}><td>{x.name}</td><td>{x.service}</td><td>{x.addendum ? "Signed" : "Missing"}</td><td>{x.reviewed || "—"}</td></tr>)}</tbody></table>

        <div className="sign"><div>LASO signature<span /></div><div>Agency head signature<span /></div><div>Date<span /></div></div>
      </article>
    </div>
  );
}
