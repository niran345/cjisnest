// Zero-dependency CJISNest API (Node 18+). Same REST contract as the Spring Boot backend.
// Run:  node mock-api/server.js            → http://localhost:8081
// Env:  PORT, CJISNEST_API_KEY (optional; clients send it as X-API-Key), CJISNEST_DATA_DIR, CORS_ORIGIN
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CONTROLS, FAMILIES, POLICY_VERSION } from "../web/src/data/controls.js";
import { score, grade, statusCounts, overdue } from "../web/src/lib/compliance.js";

const here = path.dirname(fileURLToPath(import.meta.url));

export function createServer({ apiKey = process.env.CJISNEST_API_KEY || "", dataDir = process.env.CJISNEST_DATA_DIR || path.join(here, "data"), corsOrigin = process.env.CORS_ORIGIN || "*" } = {}) {
  const file = path.join(dataDir, "workspace.json");
  const load = () => { try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return null; } };
  const save = (ws) => { fs.mkdirSync(dataDir, { recursive: true }); const tmp = `${file}.tmp`; fs.writeFileSync(tmp, JSON.stringify(ws)); fs.renameSync(tmp, file); };
  const today = () => new Date().toISOString().slice(0, 10);

  const send = (res, code, body) => {
    res.writeHead(code, {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": corsOrigin,
      "Access-Control-Allow-Headers": "Content-Type, X-API-Key",
      "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
    });
    res.end(code === 204 ? "" : JSON.stringify(body));
  };
  const readBody = (req) => new Promise((ok, fail) => {
    let b = "", n = 0;
    req.on("data", (c) => { n += c.length; if (n > 5e6) { fail(new Error("too large")); req.destroy(); } else b += c; });
    req.on("end", () => { try { ok(b ? JSON.parse(b) : null); } catch { ok(undefined); } });
  });
  const valid = (ws) => ws && typeof ws === "object" && !Array.isArray(ws) && ws.agency && typeof ws.agency === "object" && ws.controls && typeof ws.controls === "object";

  return http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://x");
    if (req.method === "OPTIONS") return send(res, 204);
    if (url.pathname === "/api/health") return send(res, 200, { status: "UP", app: "CJISNest", mode: "mock" });
    if (apiKey && req.headers["x-api-key"] !== apiKey) return send(res, 401, { error: "invalid or missing X-API-Key" });
    try {
      if (req.method === "GET" && url.pathname === "/api/controls") return send(res, 200, { policy: POLICY_VERSION, families: FAMILIES, controls: CONTROLS });
      if (req.method === "GET" && url.pathname === "/api/workspace") { const ws = load(); return ws ? send(res, 200, ws) : send(res, 404, { error: "no workspace yet" }); }
      if (req.method === "PUT" && url.pathname === "/api/workspace") {
        const ws = await readBody(req);
        if (!valid(ws)) return send(res, 400, { error: "body must be a CJISNest workspace with agency and controls" });
        save(ws);
        return send(res, 200, { ok: true, savedAt: new Date().toISOString(), score: score(ws) });
      }
      if (req.method === "GET" && url.pathname === "/api/summary") {
        const ws = load();
        if (!ws) return send(res, 404, { error: "no workspace yet" });
        const s = score(ws);
        return send(res, 200, { agency: ws.agency?.name, score: s, grade: grade(s).label, counts: statusCounts(ws), overdue: overdue(ws, today()).length, auditDate: ws.agency?.auditDate || null });
      }
      return send(res, 404, { error: "not found" });
    } catch (e) {
      return send(res, 500, { error: e.message });
    }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const PORT = Number(process.env.PORT || 8081);
  createServer().listen(PORT, () => console.log(`CJISNest mock API on http://localhost:${PORT}`));
}
