// Local persistence (localStorage + IndexedDB for evidence files) and optional server sync.
import { makeDemo } from "./demo.js";

const WS_KEY = "cjisnest-ws-v1";
const SET_KEY = "cjisnest-settings-v1";
// The user's local calendar date as YYYY-MM-DD.
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

export function loadWorkspace() {
  try { const s = localStorage.getItem(WS_KEY); if (s) return JSON.parse(s); } catch {}
  return makeDemo(today());
}
export function saveWorkspace(ws) { try { localStorage.setItem(WS_KEY, JSON.stringify(ws)); } catch {} }

export const DEFAULT_SETTINGS = { apiUrl: "", apiKey: "", aiProvider: "off", aiKey: "", aiModel: "" };
export function loadSettings() {
  const cfg = typeof window !== "undefined" ? window.CJISNEST_CONFIG || {} : {};
  let s = {};
  try { s = JSON.parse(localStorage.getItem(SET_KEY) || "{}"); } catch {}
  return { ...DEFAULT_SETTINGS, apiUrl: cfg.apiUrl || "", ...s };
}
export function saveSettings(s) { try { localStorage.setItem(SET_KEY, JSON.stringify(s)); } catch {} }

// ---- Evidence files (IndexedDB) ----
const DB = "cjisnest", STORE = "files";
function db() {
  return new Promise((ok, fail) => {
    if (typeof indexedDB === "undefined") return fail(new Error("no indexedDB"));
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  });
}
export async function putFile(id, blob) {
  const d = await db();
  return new Promise((ok, fail) => { const tx = d.transaction(STORE, "readwrite"); tx.objectStore(STORE).put(blob, id); tx.oncomplete = ok; tx.onerror = () => fail(tx.error); });
}
export async function getFile(id) {
  const d = await db();
  return new Promise((ok, fail) => { const r = d.transaction(STORE).objectStore(STORE).get(id); r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error); });
}
export async function delFile(id) {
  const d = await db();
  return new Promise((ok) => { const tx = d.transaction(STORE, "readwrite"); tx.objectStore(STORE).delete(id); tx.oncomplete = ok; tx.onerror = ok; });
}

// ---- Optional server sync (Spring Boot API in /backend or the Node mock API) ----
const headers = (s) => ({ "content-type": "application/json", ...(s.apiKey ? { "x-api-key": s.apiKey } : {}) });
export async function pullWorkspace(s) {
  const r = await fetch(`${s.apiUrl.replace(/\/$/, "")}/api/workspace`, { headers: headers(s) });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`Server error ${r.status}`);
  return r.json();
}
export async function pushWorkspace(s, ws) {
  const r = await fetch(`${s.apiUrl.replace(/\/$/, "")}/api/workspace`, { method: "PUT", headers: headers(s), body: JSON.stringify(ws) });
  if (!r.ok) throw new Error(`Server error ${r.status}`);
  return r.json();
}
export async function ping(s) {
  const r = await fetch(`${s.apiUrl.replace(/\/$/, "")}/api/health`, { headers: headers(s) });
  return r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`));
}

export function download(name, text, type = "application/json") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
