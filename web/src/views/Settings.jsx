import React, { useRef, useState } from "react";
import { Field } from "../ui.jsx";
import { download, ping, pullWorkspace, pushWorkspace } from "../lib/store.js";
import { makeDemo, emptyWorkspace } from "../lib/demo.js";

export const APP_VERSION = "1.0.0";

export default function Settings({ ws, update, replace, settings, setSettings, today, toast }) {
  const file = useRef();
  const [busy, setBusy] = useState(false);
  const a = ws.agency || {};
  const setA = (k, v) => update((w) => { w.agency = { ...w.agency, [k]: v }; });
  const S = (k, v) => setSettings({ ...settings, [k]: v });

  const importFile = async (f) => {
    try {
      const data = JSON.parse(await f.text());
      if (!data || typeof data !== "object" || !data.controls || !data.agency) throw new Error("not a CJISNest backup");
      replace(data); toast("Backup imported");
    } catch (e) { toast(`Import failed: ${e.message}`); }
  };
  const test = async () => {
    setBusy(true);
    try { const h = await ping(settings); toast(`Connected: ${h.status || "OK"}`); } catch (e) { toast(`Can't reach server: ${e.message}`); }
    setBusy(false);
  };
  const pull = async () => { setBusy(true); try { const d = await pullWorkspace(settings); if (d) { replace(d); toast("Loaded workspace from server"); } else toast("Server has no workspace yet. Click Upload."); } catch (e) { toast(e.message); } setBusy(false); };
  const push = async () => { setBusy(true); try { await pushWorkspace(settings, ws); toast("Uploaded to server"); } catch (e) { toast(e.message); } setBusy(false); };

  return (
    <div className="grid two">
      <section className="card">
        <h3>🏛️ Agency</h3>
        <div className="form2">
          <Field label="Agency name"><input value={a.name || ""} onChange={(e) => setA("name", e.target.value)} /></Field>
          <Field label="ORI" hint="Originating Agency Identifier (optional)"><input value={a.ori || ""} onChange={(e) => setA("ori", e.target.value)} /></Field>
          <Field label="State / CSA"><input value={a.state || ""} onChange={(e) => setA("state", e.target.value)} /></Field>
          <Field label="LASO name"><input value={a.laso || ""} onChange={(e) => setA("laso", e.target.value)} /></Field>
          <Field label="Next CSA / FBI audit"><input type="date" value={a.auditDate || ""} onChange={(e) => setA("auditDate", e.target.value)} /></Field>
        </div>
        {ws.demo && <p className="warnbox">You're viewing the <b>demo agency</b>. Click <b>Start fresh</b> to set up your own.</p>}
        <h3>💾 Data</h3>
        <p className="muted small">Your workspace is stored on this device. Export a backup regularly or connect a server below.</p>
        <div className="row gap wrap">
          <button className="btn" onClick={() => download(`cjisnest-backup-${today}.json`, JSON.stringify(ws, null, 2))}>⬇ Export backup</button>
          <button className="btn" onClick={() => file.current.click()}>⬆ Import backup</button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { e.target.files[0] && importFile(e.target.files[0]); e.target.value = ""; }} />
          <button className="btn" onClick={() => { replace(emptyWorkspace(ws.demo ? "My Agency" : a.name)); toast("Fresh workspace ready. Add your agency details."); }}>✨ Start fresh</button>
          <button className="btn ghost" onClick={() => { replace(makeDemo(today)); toast("Demo data loaded"); }}>↺ Load demo</button>
        </div>
        <p className="muted small">Evidence files stay in this browser's storage and are not included in the backup file. Keep the originals in your agency's records system.</p>
      </section>

      <section className="card">
        <h3>💬 AI assistant (optional)</h3>
        <p className="muted small">The assistant works offline by default. Add your own API key for smarter answers. Only a short compliance summary is sent with each question, never evidence files or staff records. The key is stored on this device only.</p>
        <div className="form2">
          <Field label="Provider"><select value={settings.aiProvider} onChange={(e) => S("aiProvider", e.target.value)}>
            <option value="off">Off (offline answers)</option><option value="anthropic">Anthropic (Claude)</option><option value="openai">OpenAI</option></select></Field>
          <Field label="Model" hint={settings.aiProvider === "anthropic" ? "default: claude-haiku-5-5" : settings.aiProvider === "openai" ? "default: gpt-4.1-mini" : ""}><input value={settings.aiModel} onChange={(e) => S("aiModel", e.target.value)} placeholder="leave blank for default" disabled={settings.aiProvider === "off"} /></Field>
        </div>
        <Field label="API key"><input type="password" value={settings.aiKey} onChange={(e) => S("aiKey", e.target.value)} placeholder="sk-…" disabled={settings.aiProvider === "off"} autoComplete="off" /></Field>

        <h3>🔄 Server sync (optional)</h3>
        <p className="muted small">Share one workspace across your team by running the included Spring Boot API on your own server or AWS GovCloud.</p>
        <Field label="Server URL"><input value={settings.apiUrl} onChange={(e) => S("apiUrl", e.target.value.trim())} placeholder="https://cjisnest.your-agency.gov" /></Field>
        <Field label="API key"><input type="password" value={settings.apiKey} onChange={(e) => S("apiKey", e.target.value)} autoComplete="off" /></Field>
        <div className="row gap wrap">
          <button className="btn" disabled={!settings.apiUrl || busy} onClick={test}>Test connection</button>
          <button className="btn" disabled={!settings.apiUrl || busy} onClick={pull}>⬇ Load from server</button>
          <button className="btn" disabled={!settings.apiUrl || busy} onClick={push}>⬆ Upload to server</button>
        </div>
        <p className="muted small">When a server is set, every change is also saved to it automatically.</p>

        <h3>ℹ️ About</h3>
        <p className="small">CJISNest v{APP_VERSION}. Independent compliance-tracking tool, not affiliated with or endorsed by the FBI. Checklist summaries paraphrase CJISSECPOL v6.1; always confirm against the official policy and your state CSA. Lifetime support: reply to your Gumroad receipt.</p>
      </section>
    </div>
  );
}
