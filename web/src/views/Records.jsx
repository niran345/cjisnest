import React, { useState } from "react";
import { TRAINING_ROLES } from "../data/controls.js";
import { deadlines, addDays, daysBetween, SCAN_EVERY, TRAINING_EVERY } from "../lib/compliance.js";
import { Pill, Field, Modal, Empty, dueText, dueTone } from "../ui.jsx";

const uid = (p) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

// ---------- People & training ----------
export function People({ ws, update, today }) {
  const [edit, setEdit] = useState(null);
  const [q, setQ] = useState("");
  const list = (ws.people || []).filter((p) => !q || p.name.toLowerCase().includes(q.toLowerCase()));
  const save = (p) => { update((w) => { const i = w.people.findIndex((x) => x.id === p.id); if (i >= 0) w.people[i] = p; else w.people.push(p); }, `Person saved: ${p.name}`); setEdit(null); };
  const del = (p) => { update((w) => { w.people = w.people.filter((x) => x.id !== p.id); }, `Person removed: ${p.name}`); setEdit(null); };

  return (
    <section className="card">
      <div className="card-head">
        <h3>🧑‍✈️ People with CJI access</h3>
        <div className="row gap"><input className="search" placeholder="🔍 Search" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn primary" onClick={() => setEdit({ id: uid("P"), name: "", role: TRAINING_ROLES[1], active: true, start: today, trained: "", fingerprint: "", mfa: false })}>＋ Add person</button></div>
      </div>
      <p className="muted small">Security awareness training is tracked every {TRAINING_EVERY} days. A fingerprint-based background check and MFA should be on file for everyone with unescorted access.</p>
      {!list.length ? <Empty icon="🧑‍✈️" text="No people yet. Add everyone with unescorted access to CJI systems or areas." /> : (
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Name</th><th>Role</th><th>Training due</th><th>Fingerprint</th><th>MFA</th><th>Status</th></tr></thead>
          <tbody>{list.map((p) => {
            const due = p.trained ? addDays(p.trained, TRAINING_EVERY) : null, d = due ? daysBetween(today, due) : -1;
            return (
              <tr key={p.id} onClick={() => setEdit({ ...p })} className="click">
                <td><b>{p.name}</b></td><td>{p.role}</td>
                <td>{due ? <Pill tone={dueTone(d)}>{due} · {dueText(d)}</Pill> : <Pill tone="bad">not recorded</Pill>}</td>
                <td>{p.fingerprint ? <Pill tone="ok">✔ {p.fingerprint}</Pill> : <Pill tone="bad">missing</Pill>}</td>
                <td>{p.mfa ? <Pill tone="ok">✔ enrolled</Pill> : <Pill tone="bad">no</Pill>}</td>
                <td>{p.active ? "Active" : "Inactive"}</td>
              </tr>);
          })}</tbody>
        </table></div>
      )}
      {edit && (
        <Modal title={edit.name ? `Edit ${edit.name}` : "Add person"} onClose={() => setEdit(null)}>
          <div className="form2">
            <Field label="Full name"><input autoFocus value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
            <Field label="Training role"><select value={edit.role} onChange={(e) => setEdit({ ...edit, role: e.target.value })}>{TRAINING_ROLES.map((r) => <option key={r}>{r}</option>)}</select></Field>
            <Field label="Access start date"><input type="date" value={edit.start} onChange={(e) => setEdit({ ...edit, start: e.target.value })} /></Field>
            <Field label="Last security training"><input type="date" value={edit.trained} onChange={(e) => setEdit({ ...edit, trained: e.target.value })} /></Field>
            <Field label="Fingerprint check completed"><input type="date" value={edit.fingerprint} onChange={(e) => setEdit({ ...edit, fingerprint: e.target.value })} /></Field>
            <Field label="Options">
              <label className="check"><input type="checkbox" checked={edit.mfa} onChange={(e) => setEdit({ ...edit, mfa: e.target.checked })} /> MFA enrolled</label>
              <label className="check"><input type="checkbox" checked={edit.active} onChange={(e) => setEdit({ ...edit, active: e.target.checked })} /> Active (has access)</label>
            </Field>
          </div>
          <p className="muted small">Store dates only. Do not record criminal history results here.</p>
          <div className="row gap end">
            {ws.people.some((x) => x.id === edit.id) && <button className="btn danger" onClick={() => del(edit)}>Remove</button>}
            <button className="btn primary" disabled={!edit.name.trim()} onClick={() => save({ ...edit, name: edit.name.trim() })}>Save</button>
          </div>
        </Modal>
      )}
    </section>
  );
}

// ---------- Calendar & scans ----------
const KIND = { control: ["✅", "Control review"], poam: ["🎯", "POA&M target"], training: ["🎓", "Training"], fingerprint: ["🖐️", "Fingerprint"], scan: ["🔎", "Vulnerability scan"], vendor: ["🤝", "Vendor"], audit: ["🏛️", "Audit"] };

export function Calendar({ ws, update, today, go }) {
  const [kind, setKind] = useState("all");
  const [scan, setScan] = useState(null);
  const all = deadlines(ws, today).filter((d) => kind === "all" || d.kind === kind);
  const groups = [["Overdue", all.filter((d) => d.days < 0)], ["Next 30 days", all.filter((d) => d.days >= 0 && d.days <= 30)], ["Next 90 days", all.filter((d) => d.days > 30 && d.days <= 90)], ["Later", all.filter((d) => d.days > 90)]];
  const scans = [...(ws.scans || [])].sort((a, b) => (a.date < b.date ? 1 : -1));
  const saveScan = (s) => { update((w) => { const i = w.scans.findIndex((x) => x.id === s.id); if (i >= 0) w.scans[i] = s; else w.scans.push(s); w.controls["SI-VS"] = { ...(w.controls["SI-VS"] || { status: "in_progress" }), reviewed: s.date }; }, `Scan logged ${s.date}`); setScan(null); };
  const jump = (d) => go(d.kind === "control" || d.kind === "poam" ? "controls" : d.kind === "training" || d.kind === "fingerprint" ? "people" : d.kind === "vendor" ? "vendors" : d.kind === "audit" ? "settings" : "calendar", d.ref);

  return (
    <div className="grid two">
      <section className="card">
        <div className="card-head"><h3>📅 Compliance calendar</h3>
          <select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Type filter"><option value="all">All types</option>{Object.entries(KIND).map(([k, [ic, l]]) => <option key={k} value={k}>{ic} {l}</option>)}</select></div>
        {groups.map(([g, items]) => items.length > 0 && (
          <div key={g}><h4 className={`grp ${g === "Overdue" ? "bad" : ""}`}>{g} · {items.length}</h4>
            <ul className="list">{items.map((d, i) => (
              <li key={i} onClick={() => d.kind !== "scan" && jump(d)}><span className="li-ic">{KIND[d.kind][0]}</span><span className="li-main">{d.title}<small>{d.due}{d.detail ? ` · ${d.detail}` : ""}</small></span><Pill tone={dueTone(d.days)}>{dueText(d.days)}</Pill></li>
            ))}</ul></div>
        ))}
        {!all.length && <Empty icon="📅" text="No dated items yet." />}
      </section>
      <section className="card">
        <div className="card-head"><h3>🔎 Vulnerability scans</h3><button className="btn primary" onClick={() => setScan({ id: uid("S"), date: today, tool: "", critical: 0, high: 0, fixed: false })}>＋ Log scan</button></div>
        <p className="muted small">Scan at least every {SCAN_EVERY} days and after security incidents. Logging a scan updates control SI-VS.</p>
        {!scans.length ? <Empty icon="🔎" text="No scans logged yet." /> : (
          <ul className="list">{scans.map((s) => (
            <li key={s.id} onClick={() => setScan({ ...s })}><span className="li-ic">🔎</span><span className="li-main">{s.date} · {s.tool || "Scanner"}<small>{s.critical} critical · {s.high} high</small></span><Pill tone={s.fixed ? "ok" : "warn"}>{s.fixed ? "remediated" : "open findings"}</Pill></li>
          ))}</ul>)}
      </section>
      {scan && (
        <Modal title="Vulnerability scan" onClose={() => setScan(null)}>
          <div className="form2">
            <Field label="Scan date"><input type="date" value={scan.date} onChange={(e) => setScan({ ...scan, date: e.target.value })} /></Field>
            <Field label="Tool / provider"><input value={scan.tool} onChange={(e) => setScan({ ...scan, tool: e.target.value })} placeholder="e.g. Nessus, Qualys, state CSA" /></Field>
            <Field label="Critical findings"><input type="number" min="0" value={scan.critical} onChange={(e) => setScan({ ...scan, critical: +e.target.value })} /></Field>
            <Field label="High findings"><input type="number" min="0" value={scan.high} onChange={(e) => setScan({ ...scan, high: +e.target.value })} /></Field>
          </div>
          <label className="check"><input type="checkbox" checked={scan.fixed} onChange={(e) => setScan({ ...scan, fixed: e.target.checked })} /> All critical/high findings remediated</label>
          <div className="row gap end"><button className="btn primary" onClick={() => saveScan(scan)}>Save scan</button></div>
        </Modal>
      )}
    </div>
  );
}

// ---------- Incidents ----------
export function Incidents({ ws, update, today }) {
  const [edit, setEdit] = useState(null);
  const list = [...(ws.incidents || [])].sort((a, b) => (a.date < b.date ? 1 : -1));
  const save = (x) => { update((w) => { const i = w.incidents.findIndex((y) => y.id === x.id); if (i >= 0) w.incidents[i] = x; else w.incidents.push(x); }, `Incident saved: ${x.title}`); setEdit(null); };
  return (
    <section className="card">
      <div className="card-head"><h3>🚨 Security incidents</h3><button className="btn primary" onClick={() => setEdit({ id: `INC-${(ws.incidents || []).length + 1}-${Date.now().toString(36).slice(-3)}`, date: today, title: "", severity: "Low", status: "Open", reportedToCSA: false, actions: "" })}>＋ Log incident</button></div>
      <p className="muted small">Record security incidents (lost devices, phishing, malware, unauthorized access) and when they were reported to your state CSA ISO. Describe what happened in general terms only.</p>
      {!list.length ? <Empty icon="🛡️" text="No incidents logged." /> : (
        <ul className="list">{list.map((x) => (
          <li key={x.id} onClick={() => setEdit({ ...x })}><span className="li-ic">{x.status === "Closed" ? "✅" : "🚨"}</span>
            <span className="li-main">{x.title}<small>{x.date} · {x.id} · severity {x.severity}</small></span>
            <span className="ctrl-tags"><Pill tone={x.status === "Closed" ? "ok" : "warn"}>{x.status}</Pill><Pill tone={x.reportedToCSA ? "ok" : "bad"}>{x.reportedToCSA ? "reported to CSA" : "not reported"}</Pill></span></li>
        ))}</ul>)}
      {edit && (
        <Modal title="Incident" onClose={() => setEdit(null)}>
          <div className="form2">
            <Field label="Date"><input type="date" value={edit.date} onChange={(e) => setEdit({ ...edit, date: e.target.value })} /></Field>
            <Field label="Severity"><select value={edit.severity} onChange={(e) => setEdit({ ...edit, severity: e.target.value })}>{["Low", "Medium", "High", "Critical"].map((s) => <option key={s}>{s}</option>)}</select></Field>
            <Field label="Status"><select value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value })}>{["Open", "Contained", "Closed"].map((s) => <option key={s}>{s}</option>)}</select></Field>
            <Field label="Reported"><label className="check"><input type="checkbox" checked={edit.reportedToCSA} onChange={(e) => setEdit({ ...edit, reportedToCSA: e.target.checked })} /> Reported to state CSA ISO</label></Field>
          </div>
          <Field label="Short title"><input autoFocus value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} placeholder="e.g. Patrol laptop stolen from vehicle" /></Field>
          <Field label="Actions taken"><textarea rows={3} value={edit.actions || ""} onChange={(e) => setEdit({ ...edit, actions: e.target.value })} placeholder="Containment, wipe, password resets, lessons learned…" /></Field>
          <div className="row gap end"><button className="btn primary" disabled={!edit.title.trim()} onClick={() => save(edit)}>Save</button></div>
        </Modal>
      )}
    </section>
  );
}

// ---------- Vendors ----------
export function Vendors({ ws, update, today }) {
  const [edit, setEdit] = useState(null);
  const save = (v) => { update((w) => { const i = w.vendors.findIndex((y) => y.id === v.id); if (i >= 0) w.vendors[i] = v; else w.vendors.push(v); }, `Vendor saved: ${v.name}`); setEdit(null); };
  const del = (v) => { update((w) => { w.vendors = w.vendors.filter((y) => y.id !== v.id); }, `Vendor removed: ${v.name}`); setEdit(null); };
  return (
    <section className="card">
      <div className="card-head"><h3>🤝 Vendors & contractors</h3><button className="btn primary" onClick={() => setEdit({ id: uid("V"), name: "", service: "", addendum: false, reviewed: "" })}>＋ Add vendor</button></div>
      <p className="muted small">Every contractor or service with access to CJI needs a signed CJIS Security Addendum and a yearly review (supply chain risk management).</p>
      {!(ws.vendors || []).length ? <Empty icon="🤝" text="No vendors yet." /> : (
        <ul className="list">{ws.vendors.map((v) => {
          const d = v.reviewed ? daysBetween(today, addDays(v.reviewed, 365)) : -1;
          return (<li key={v.id} onClick={() => setEdit({ ...v })}><span className="li-ic">🏢</span><span className="li-main">{v.name}<small>{v.service}</small></span>
            <span className="ctrl-tags"><Pill tone={v.addendum ? "ok" : "bad"}>{v.addendum ? "addendum signed" : "addendum missing"}</Pill><Pill tone={v.reviewed ? dueTone(d) : "bad"}>{v.reviewed ? `review ${dueText(d)}` : "never reviewed"}</Pill></span></li>);
        })}</ul>)}
      {edit && (
        <Modal title="Vendor" onClose={() => setEdit(null)}>
          <Field label="Vendor name"><input autoFocus value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
          <Field label="Service provided"><input value={edit.service} onChange={(e) => setEdit({ ...edit, service: e.target.value })} placeholder="e.g. Hosted RMS, MDT support, cloud email" /></Field>
          <div className="form2">
            <Field label="Last risk review"><input type="date" value={edit.reviewed} onChange={(e) => setEdit({ ...edit, reviewed: e.target.value })} /></Field>
            <Field label="Agreement"><label className="check"><input type="checkbox" checked={edit.addendum} onChange={(e) => setEdit({ ...edit, addendum: e.target.checked })} /> CJIS Security Addendum signed</label></Field>
          </div>
          <div className="row gap end">
            {ws.vendors.some((x) => x.id === edit.id) && <button className="btn danger" onClick={() => del(edit)}>Remove</button>}
            <button className="btn primary" disabled={!edit.name.trim()} onClick={() => save(edit)}>Save</button>
          </div>
        </Modal>
      )}
    </section>
  );
}
