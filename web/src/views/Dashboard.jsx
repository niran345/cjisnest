import React from "react";
import { score, grade, familyScores, statusCounts, deadlines, peopleStats, evidenceCoverage, daysBetween } from "../lib/compliance.js";
import { Ring, Bar, Pill, dueText, dueTone } from "../ui.jsx";

const KIND_IC = { control: "✅", poam: "🎯", training: "🎓", fingerprint: "🖐️", scan: "🔎", vendor: "🤝", audit: "🏛️" };

export default function Dashboard({ ws, today, go, ask }) {
  const s = score(ws), g = grade(s), n = statusCounts(ws), p = peopleStats(ws, today);
  const all = deadlines(ws, today);
  const od = all.filter((d) => d.days < 0), soon = all.filter((d) => d.days >= 0 && d.days <= 30 && d.kind !== "audit");
  const auditDays = ws.agency?.auditDate ? daysBetween(today, ws.agency.auditDate) : null;
  const fams = familyScores(ws).sort((a, b) => a.score - b.score);

  return (
    <div className="grid dash">
      <section className="card hero">
        <Ring value={s} tone={g.tone} label="readiness" />
        <div className="hero-txt">
          <h2>{g.label}</h2>
          <p className="muted">Weighted CJIS readiness across {Object.values(n).reduce((a, b) => a + b, 0)} controls in 20 families.</p>
          <div className="chips">
            <Pill tone="ok">{n.implemented} implemented</Pill>
            <Pill tone="warn">{n.in_progress} in progress</Pill>
            <Pill tone="bad">{n.not_started} not started</Pill>
            <Pill>{n.na} N/A</Pill>
          </div>
          <div className="row gap">
            <button className="btn primary" onClick={() => go("controls")}>Work on controls →</button>
            <button className="btn" onClick={() => go("audit")}>🖨 Audit pack</button>
            <button className="btn" onClick={() => ask("What should we fix first?")}>💬 What should we fix first?</button>
          </div>
        </div>
        {auditDays !== null && (
          <div className={`countdown ${auditDays < 30 ? "bad" : auditDays < 90 ? "warn" : "ok"}`}>
            <b>{auditDays >= 0 ? auditDays : 0}</b><span>days to audit</span><small>{ws.agency.auditDate}</small>
          </div>
        )}
      </section>

      <section className="kpis">
        <button className="kpi" onClick={() => go("calendar")}><b className={od.length ? "bad" : "ok"}>{od.length}</b><span>Overdue items</span></button>
        <button className="kpi" onClick={() => go("calendar")}><b className="warn">{soon.length}</b><span>Due in 30 days</span></button>
        <button className="kpi" onClick={() => go("people")}><b>{p.trainedOk}/{p.total}</b><span>Training current</span></button>
        <button className="kpi" onClick={() => go("people")}><b>{p.mfa}/{p.total}</b><span>MFA enrolled</span></button>
        <button className="kpi" onClick={() => go("people")}><b>{p.fingerprint}/{p.total}</b><span>Fingerprint checks</span></button>
        <button className="kpi" onClick={() => go("controls")}><b>{evidenceCoverage(ws)}%</b><span>Evidence coverage</span></button>
      </section>

      <section className="card">
        <div className="card-head"><h3>⚠️ Needs attention</h3><button className="btn small ghost" onClick={() => go("calendar")}>Calendar →</button></div>
        {[...od, ...soon].length === 0 ? <p className="muted">Nothing overdue or due in the next 30 days. 🎉</p> : (
          <ul className="list">
            {[...od, ...soon].slice(0, 9).map((d, i) => (
              <li key={i} onClick={() => go(d.kind === "control" || d.kind === "poam" ? "controls" : d.kind === "training" || d.kind === "fingerprint" ? "people" : d.kind === "vendor" ? "vendors" : "calendar", d.ref)}>
                <span className="li-ic">{KIND_IC[d.kind]}</span>
                <span className="li-main">{d.title}<small>{d.due}{d.detail ? ` · ${d.detail}` : ""}</small></span>
                <Pill tone={dueTone(d.days)}>{dueText(d.days)}</Pill>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <div className="card-head"><h3>📊 By control family</h3><small className="muted">weakest first</small></div>
        <div className="fams">
          {fams.map((f) => (
            <button key={f.code} className="fam" onClick={() => go("controls", `fam:${f.code}`)}>
              <span className="fam-name">{f.icon} {f.name}</span>
              <Bar value={f.score} />
              <span className="fam-num">{f.score}%</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
