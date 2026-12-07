import React, { useMemo, useState, useEffect } from "react";
import { CONTROLS, FAMILIES, STATUSES, STATUS_LABEL } from "../data/controls.js";
import { score, addDays, daysBetween } from "../lib/compliance.js";
import { putFile, getFile, delFile } from "../lib/store.js";
import { Pill, Bar, Field, STATUS_TONE, PRI_TONE, fmtSize, dueText, dueTone } from "../ui.jsx";

const MAX_FILE = 25 * 1024 * 1024;

export default function Controls({ ws, update, today, focus, toast, ask }) {
  const [fam, setFam] = useState("all");
  const [status, setStatus] = useState("all");
  const [pri, setPri] = useState("all");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(null);

  useEffect(() => {
    if (!focus) return;
    if (focus.startsWith("fam:")) { setFam(focus.slice(4)); setSel(null); }
    else if (CONTROLS.some((c) => c.id === focus)) setSel(focus);
  }, [focus]);

  const st = (id) => ws.controls[id] || { status: "not_started" };
  const shown = useMemo(() => CONTROLS.filter((c) =>
    (fam === "all" || c.fam === fam) && (status === "all" || st(c.id).status === status) && (pri === "all" || c.pri === pri) &&
    (!q || `${c.id} ${c.title} ${c.sum}`.toLowerCase().includes(q.toLowerCase()))), [fam, status, pri, q, ws]);

  const famList = FAMILIES.map((f) => ({ ...f, score: score(ws, CONTROLS.filter((c) => c.fam === f.code)) }));
  const cur = sel && CONTROLS.find((c) => c.id === sel);

  return (
    <div className="split">
      <aside className="card side">
        <button className={`side-item ${fam === "all" ? "on" : ""}`} onClick={() => setFam("all")}>📚 All families <span>{score(ws)}%</span></button>
        {famList.map((f) => (
          <button key={f.code} className={`side-item ${fam === f.code ? "on" : ""}`} onClick={() => setFam(f.code)}>{f.icon} {f.name}<span>{f.score}%</span></button>
        ))}
      </aside>

      <section className="card">
        <div className="filters">
          <input className="search" placeholder="🔍 Search controls (e.g. MFA, AC-2, disposal)" value={q} onChange={(e) => setQ(e.target.value)} />
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status filter">
            <option value="all">All statuses</option>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select>
          <select value={pri} onChange={(e) => setPri(e.target.value)} aria-label="Priority filter">
            <option value="all">All priorities</option><option value="high">High</option><option value="med">Medium</option><option value="low">Low</option>
          </select>
        </div>
        <p className="muted small">{shown.length} control{shown.length === 1 ? "" : "s"} · checklist summaries paraphrase CJISSECPOL v6.1. Confirm details in the official policy.</p>
        <ul className="ctrl-list">
          {shown.map((c) => {
            const s = st(c.id);
            const overdueReview = !!c.every && !!s.reviewed && daysBetween(today, addDays(s.reviewed, c.every)) < 0;
            return (
              <li key={c.id} className={sel === c.id ? "on" : ""} onClick={() => setSel(c.id)}>
                <span className="cid">{c.id}</span>
                <span className="li-main">{c.title}<small>{c.sum}</small></span>
                <span className="ctrl-tags">
                  <Pill tone={PRI_TONE[c.pri]}>{c.pri}</Pill>
                  <Pill tone={STATUS_TONE[s.status]}>{STATUS_LABEL[s.status]}</Pill>
                  {(s.evidence || []).length > 0 && <Pill>📎 {s.evidence.length}</Pill>}
                  {overdueReview && <Pill tone="bad">review overdue</Pill>}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      {cur && <Detail key={cur.id} c={cur} s={st(cur.id)} update={update} today={today} toast={toast} close={() => setSel(null)} ask={ask} />}
    </div>
  );
}

function Detail({ c, s, update, today, toast, close, ask }) {
  const set = (patch, log) => update((w) => { w.controls[c.id] = { ...(w.controls[c.id] || { status: "not_started" }), ...patch }; }, log);
  const fam = FAMILIES.find((f) => f.code === c.fam);
  const nextReview = c.every && s.reviewed ? addDays(s.reviewed, c.every) : null;

  const attach = async (files) => {
    for (const f of files) {
      if (f.size > MAX_FILE) { toast(`${f.name} is over 25 MB`); continue; }
      const id = `ev-${c.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      try { await putFile(id, f); } catch { toast("This browser can't store files. Use the desktop app."); return; }
      update((w) => { const x = w.controls[c.id] || { status: "not_started" }; x.evidence = [...(x.evidence || []), { id, name: f.name, size: f.size, added: today, stored: true }]; w.controls[c.id] = x; }, `Evidence added to ${c.id}: ${f.name}`);
    }
    toast("Evidence attached");
  };
  const open = async (e) => {
    const blob = e.stored ? await getFile(e.id).catch(() => null) : null;
    if (!blob) return toast("Demo file: no content stored. Attach your own evidence.");
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = e.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  const remove = async (e) => {
    if (e.stored) await delFile(e.id).catch(() => {});
    update((w) => { w.controls[c.id].evidence = (w.controls[c.id].evidence || []).filter((x) => x.id !== e.id); }, `Evidence removed from ${c.id}`);
  };

  return (
    <section className="card detail">
      <div className="card-head"><h3><span className="cid">{c.id}</span> {c.title}</h3><button className="btn ghost small" onClick={close} aria-label="Close">✕</button></div>
      <p className="muted small">{fam.icon} {fam.name} · <Pill tone={PRI_TONE[c.pri]}>{c.pri} priority</Pill></p>
      <p>{c.sum}</p>
      <div className="seg" role="radiogroup" aria-label="Status">
        {STATUSES.map((x) => <button key={x} className={`${s.status === x ? "on " + STATUS_TONE[x] : ""}`} onClick={() => set({ status: x, ...(x === "implemented" && !s.reviewed ? { reviewed: today } : {}) }, `${c.id} → ${STATUS_LABEL[x]}`)}>{STATUS_LABEL[x]}</button>)}
      </div>
      <div className="form2">
        <Field label="Owner"><input value={s.owner || ""} onChange={(e) => set({ owner: e.target.value })} placeholder="Name / role" /></Field>
        <Field label="Target date" hint={s.due && s.status !== "implemented" ? dueText(daysBetween(today, s.due)) : "for the POA&M"}><input type="date" value={s.due || ""} onChange={(e) => set({ due: e.target.value })} /></Field>
        <Field label="Last reviewed" hint={nextReview ? `next review ${nextReview} (${dueText(daysBetween(today, nextReview))})` : c.every ? `review every ${c.every} days` : ""}>
          <div className="row"><input type="date" value={s.reviewed || ""} onChange={(e) => set({ reviewed: e.target.value })} /><button className="btn small" onClick={() => set({ reviewed: today }, `${c.id} reviewed`)}>Today</button></div>
        </Field>
      </div>
      <Field label="Implementation notes"><textarea rows={3} value={s.note || ""} onChange={(e) => set({ note: e.target.value })} placeholder="How is this control met? Systems, settings, procedures…" /></Field>

      <div className="card-head"><h4>📎 Evidence</h4><small className="muted">idea: {c.tip}</small></div>
      <ul className="ev">
        {(s.evidence || []).map((e) => (
          <li key={e.id}><button className="linkish" onClick={() => open(e)}>📄 {e.name}</button><small>{fmtSize(e.size)} · {e.added}</small><button className="btn ghost small" onClick={() => remove(e)} aria-label={`Remove ${e.name}`}>🗑</button></li>
        ))}
        {!(s.evidence || []).length && <li className="muted">No evidence yet.</li>}
      </ul>
      <label className="btn drop">⬆ Attach evidence<input type="file" multiple hidden onChange={(e) => { attach([...e.target.files]); e.target.value = ""; }} /></label>
      <p className="warnbox">⚠️ Upload proof of controls (policies, screenshots, reports). Never upload criminal justice information itself.</p>
      <button className="btn wide" onClick={() => ask(`Explain ${c.id}`)}>💬 Ask about {c.id}</button>
      {nextReview && <div className="mini"><Bar value={Math.max(0, Math.min(100, Math.round((1 - daysBetween(today, nextReview) / c.every) * 100)))} tone={dueTone(daysBetween(today, nextReview))} /><small className="muted">review cycle</small></div>}
    </section>
  );
}
