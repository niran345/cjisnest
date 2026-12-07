import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createServer } from "../server.js";
import { makeDemo } from "../../web/src/lib/demo.js";

async function start(opts) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "cjisnest-"));
  const srv = createServer({ dataDir, ...opts });
  await new Promise((ok) => srv.listen(0, ok));
  const base = `http://127.0.0.1:${srv.address().port}`;
  return { srv, base, dataDir };
}

test("health, catalog, workspace round trip and summary", async () => {
  const { srv, base, dataDir } = await start();
  try {
    assert.equal((await (await fetch(`${base}/api/health`)).json()).status, "UP");
    const cat = await (await fetch(`${base}/api/controls`)).json();
    assert.equal(cat.families.length, 20);
    assert.ok(cat.controls.length >= 80);
    assert.equal((await fetch(`${base}/api/workspace`)).status, 404);
    const ws = makeDemo("2026-12-07");
    const put = await fetch(`${base}/api/workspace`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(ws) });
    assert.equal(put.status, 200);
    assert.ok((await put.json()).score > 0);
    const got = await (await fetch(`${base}/api/workspace`)).json();
    assert.equal(got.agency.name, ws.agency.name);
    assert.deepEqual(Object.keys(got.controls).length, Object.keys(ws.controls).length);
    const sum = await (await fetch(`${base}/api/summary`)).json();
    assert.equal(sum.agency, ws.agency.name);
    assert.ok(sum.score > 0 && sum.counts.implemented > 0);
    assert.ok(fs.existsSync(path.join(dataDir, "workspace.json")));
  } finally { srv.close(); }
});

test("rejects invalid workspaces", async () => {
  const { srv, base } = await start();
  try {
    for (const body of ["[]", "{}", '{"agency":{}}', "not json"]) {
      const r = await fetch(`${base}/api/workspace`, { method: "PUT", headers: { "content-type": "application/json" }, body });
      assert.equal(r.status, 400, body);
    }
    assert.equal((await fetch(`${base}/api/nope`)).status, 404);
  } finally { srv.close(); }
});

test("API key is enforced except for health and CORS preflight", async () => {
  const { srv, base } = await start({ apiKey: "s3cret" });
  try {
    assert.equal((await fetch(`${base}/api/health`)).status, 200);
    assert.equal((await fetch(`${base}/api/controls`)).status, 401);
    assert.equal((await fetch(`${base}/api/controls`, { headers: { "x-api-key": "wrong" } })).status, 401);
    assert.equal((await fetch(`${base}/api/controls`, { headers: { "x-api-key": "s3cret" } })).status, 200);
    assert.equal((await fetch(`${base}/api/workspace`, { method: "OPTIONS" })).status, 204);
  } finally { srv.close(); }
});
