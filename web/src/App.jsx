import React, { useCallback, useEffect, useRef, useState } from "react";
import { loadWorkspace, saveWorkspace, loadSettings, saveSettings, pushWorkspace, today as todayFn } from "./lib/store.js";
import { overdue } from "./lib/compliance.js";
import Dashboard from "./views/Dashboard.jsx";
import Controls from "./views/Controls.jsx";
import { People, Calendar, Incidents, Vendors } from "./views/Records.jsx";
import AuditPack from "./views/AuditPack.jsx";
import Settings from "./views/Settings.jsx";
import Chat from "./views/Chat.jsx";

const TABS = [
  ["dashboard", "🏠", "Dashboard"],
  ["controls", "✅", "Controls"],
  ["people", "🧑‍✈️", "People"],
  ["calendar", "📅", "Calendar"],
  ["incidents", "🚨", "Incidents", "Incid."],
  ["vendors", "🤝", "Vendors"],
  ["audit", "🖨", "Audit Pack", "Audit"],
  ["settings", "⚙️", "Settings"],
];

function useInstall() {
  const [prompt, setPrompt] = useState(null);
  const [installed, setInstalled] = useState(() => window.matchMedia?.("(display-mode: standalone)").matches);
  useEffect(() => {
    const onPrompt = (e) => { e.preventDefault(); setPrompt(e); };
    const onInstalled = () => { setInstalled(true); setPrompt(null); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const shell = /Electron|Capacitor/i.test(navigator.userAgent) || !!window.Capacitor;
  return { canInstall: !!prompt && !installed, ios: ios && !installed && !shell, install: async () => { if (!prompt) return; prompt.prompt(); await prompt.userChoice; setPrompt(null); } };
}

export default function App() {
  const [ws, setWs] = useState(loadWorkspace);
  const [settings, setSettingsState] = useState(loadSettings);
  const [tab, setTab] = useState(() => (TABS.some(([k]) => k === location.hash.slice(1)) ? location.hash.slice(1) : "dashboard"));
  const [focus, setFocus] = useState(null);
  const [toastMsg, setToastMsg] = useState(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [seed, setSeed] = useState(null);
  const [iosHelp, setIosHelp] = useState(false);
  const [today, setToday] = useState(todayFn);
  const inst = useInstall();
  const pushTimer = useRef();

  const toast = useCallback((m) => { setToastMsg(m); clearTimeout(toast.t); toast.t = setTimeout(() => setToastMsg(null), 3200); }, []);

  const persist = useCallback((next) => {
    saveWorkspace(next);
    if (settings.apiUrl) {
      clearTimeout(pushTimer.current);
      pushTimer.current = setTimeout(() => pushWorkspace(settings, next).catch(() => toast("Saved on this device. Server sync failed.")), 800);
    }
  }, [settings, toast]);

  const update = useCallback((fn, log) => {
    setWs((prev) => {
      const next = structuredClone(prev);
      next.controls ||= {}; next.people ||= []; next.scans ||= []; next.incidents ||= []; next.vendors ||= []; next.activity ||= [];
      fn(next);
      if (log) next.activity = [{ at: new Date().toISOString(), text: log }, ...next.activity].slice(0, 200);
      persist(next);
      return next;
    });
  }, [persist]);
  const replace = useCallback((data) => { setWs(data); persist(data); }, [persist]);
  const setSettings = (s) => { setSettingsState(s); saveSettings(s); };

  const go = (t, f = null) => { setTab(t); setFocus(f); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const ask = (q) => { setSeed(q); setChatOpen(true); };

  useEffect(() => { history.replaceState(null, "", "#" + tab); }, [tab]);
  useEffect(() => {
    const onHash = () => { const h = location.hash.slice(1); if (TABS.some(([k]) => k === h)) setTab(h); };
    window.addEventListener("hashchange", onHash);
    const tick = setInterval(() => setToday(todayFn()), 60000);
    return () => { window.removeEventListener("hashchange", onHash); clearInterval(tick); };
  }, []);

  const od = overdue(ws, today).length;
  const props = { ws, update, today, go, toast, ask };

  return (
    <div className="app">
      <header className="top noprint">
        <div className="brand">
          <svg viewBox="0 0 40 40" className="logo" aria-hidden="true"><path d="M20 3 6 8v10c0 9 6 16 14 19 8-3 14-10 14-19V8L20 3Z" fill="#0B1F3A" /><path d="M20 6.5 9 10.5v7.8c0 7.2 4.6 12.8 11 15.4 6.4-2.6 11-8.2 11-15.4v-7.8L20 6.5Z" fill="#1E5AA8" /><path d="m14.5 19.5 4 4 7.5-8" stroke="#F2C14E" strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <div><b>CJIS<span className="usa">Nest</span></b><small>{ws.agency?.name || "CJIS compliance tracker"}</small></div>
        </div>
        {ws.demo && <span className="demo">● Demo agency</span>}
        <div className="tools">
          {inst.canInstall && <button className="btn install" onClick={inst.install}>⬇ Install app</button>}
          {inst.ios && <button className="btn install" onClick={() => setIosHelp(true)}>⬇ Install app</button>}
          <button className="btn askbtn" onClick={() => setChatOpen(true)}>💬 Ask</button>
        </div>
      </header>
      <nav className="tabs noprint" aria-label="Sections">
        {TABS.map(([k, ic, lbl, short]) => (
          <button key={k} className={tab === k ? "on" : ""} onClick={() => go(k)} aria-current={tab === k ? "page" : undefined}>
            <span className="ic">{ic}</span><span className="lbl">{lbl}</span><span className="lbls">{short || lbl}</span>{k === "calendar" && od > 0 && <span className="badge">{od}</span>}
          </button>
        ))}
      </nav>
      <main>
        {tab === "dashboard" && <Dashboard {...props} />}
        {tab === "controls" && <Controls {...props} focus={focus} />}
        {tab === "people" && <People {...props} />}
        {tab === "calendar" && <Calendar {...props} />}
        {tab === "incidents" && <Incidents {...props} />}
        {tab === "vendors" && <Vendors {...props} />}
        {tab === "audit" && <AuditPack {...props} />}
        {tab === "settings" && <Settings {...props} replace={replace} settings={settings} setSettings={setSettings} />}
      </main>
      <footer className="foot noprint">CJISNest · independent compliance tracker, not affiliated with the FBI · confirm requirements in the official CJISSECPOL</footer>
      <div className="noprint"><Chat ws={ws} today={today} settings={settings} open={chatOpen} setOpen={setChatOpen} seed={seed} clearSeed={() => setSeed(null)} /></div>
      {toastMsg && <div className="toast noprint" role="status">{toastMsg}</div>}
      {iosHelp && (
        <div className="modal" onClick={() => setIosHelp(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <h3>⬇ Install on iPhone / iPad</h3>
            <p>In Safari, tap <b>Share</b> ⬆️ then <b>Add to Home Screen</b> ➕. CJISNest then opens full-screen and works offline.</p>
            <button className="btn primary wide" onClick={() => setIosHelp(false)}>OK</button>
          </div>
        </div>
      )}
    </div>
  );
}
