import test from "node:test";
import assert from "node:assert/strict";
import { CONTROLS, FAMILIES, STATUSES } from "../src/data/controls.js";
import { score, familyScores, deadlines, overdue, gaps, peopleStats, addDays, daysBetween, evidenceCoverage, grade } from "../src/lib/compliance.js";
import { makeDemo, emptyWorkspace } from "../src/lib/demo.js";

const T = "2026-12-07";

test("control catalog is well formed", () => {
  const ids = new Set();
  for (const c of CONTROLS) {
    assert.ok(!ids.has(c.id), `duplicate ${c.id}`); ids.add(c.id);
    assert.ok(FAMILIES.some((f) => f.code === c.fam), `${c.id} has unknown family`);
    assert.ok(["high", "med", "low"].includes(c.pri));
    assert.ok(c.title && c.sum.length > 20);
  }
  for (const f of FAMILIES) assert.ok(CONTROLS.some((c) => c.fam === f.code), `${f.code} has no controls`);
  assert.equal(FAMILIES.length, 20);
  assert.ok(CONTROLS.length >= 80);
});

test("date helpers", () => {
  assert.equal(addDays("2026-12-07", 90), "2027-03-07");
  assert.equal(daysBetween("2026-12-07", "2026-12-17"), 10);
  assert.equal(daysBetween("2026-03-01", "2026-03-31"), 30);
});

test("empty workspace scores 0 and all controls are gaps", () => {
  const ws = emptyWorkspace();
  assert.equal(score(ws), 0);
  assert.equal(gaps(ws).length, CONTROLS.length);
  assert.equal(gaps(ws)[0].pri, "high");
  assert.equal(grade(0).label, "High risk");
});

test("weighted scoring: implemented full, in progress half, N/A excluded", () => {
  const ws = emptyWorkspace();
  CONTROLS.forEach((c) => (ws.controls[c.id] = { status: "implemented" }));
  assert.equal(score(ws), 100);
  CONTROLS.forEach((c) => (ws.controls[c.id] = { status: "in_progress" }));
  assert.equal(score(ws), 50);
  CONTROLS.forEach((c) => (ws.controls[c.id] = { status: "na" }));
  assert.equal(score(ws), 100);
  const one = emptyWorkspace();
  one.controls["IA-2"] = { status: "implemented" }; // high = weight 3
  one.controls["AC-8"] = { status: "implemented" }; // low = weight 1
  const total = CONTROLS.reduce((s, c) => s + ({ high: 3, med: 2, low: 1 })[c.pri], 0);
  assert.equal(score(one), Math.round((4 / total) * 100));
});

test("family scores cover every family", () => {
  const fs = familyScores(makeDemo(T));
  assert.equal(fs.length, 20);
  for (const f of fs) { assert.ok(f.score >= 0 && f.score <= 100); assert.equal(Object.values(f.counts).reduce((a, b) => a + b, 0), f.total); }
});

test("deadlines: training, fingerprints, scans, vendors, reviews", () => {
  const ws = emptyWorkspace();
  ws.people.push({ id: "P1", name: "A", active: true, trained: "2025-12-01", fingerprint: "", start: "2025-01-01" });
  ws.people.push({ id: "P2", name: "B", active: false, trained: "", fingerprint: "" });
  ws.scans.push({ id: "S1", date: "2026-10-01" });
  ws.vendors.push({ id: "V1", name: "Vendor", addendum: false });
  ws.controls["SI-2"] = { status: "implemented", reviewed: "2026-10-01" }; // every 30 days
  const d = deadlines(ws, T);
  const find = (k) => d.filter((x) => x.kind === k);
  assert.equal(find("training").length, 1, "inactive people are skipped");
  assert.equal(find("training")[0].due, "2026-12-01");
  assert.equal(find("fingerprint").length, 1);
  assert.equal(find("scan")[0].due, "2026-12-30");
  assert.equal(find("vendor").length, 1);
  assert.equal(find("control")[0].due, "2026-10-31");
  const od = overdue(ws, T).map((x) => x.kind).sort();
  assert.deepEqual(od, ["control", "fingerprint", "training"]);
  for (let i = 1; i < d.length; i++) assert.ok(d[i - 1].due <= d[i].due, "sorted by due date");
});

test("no scan recorded means a scan is due today", () => {
  const s = deadlines(emptyWorkspace(), T).find((x) => x.kind === "scan");
  assert.equal(s.days, 0);
});

test("demo workspace is realistic", () => {
  const ws = makeDemo(T);
  const s = score(ws);
  assert.ok(s > 50 && s < 90, `demo score ${s}`);
  for (const id of Object.keys(ws.controls)) assert.ok(STATUSES.includes(ws.controls[id].status));
  const p = peopleStats(ws, T);
  assert.equal(p.total, 12);
  assert.ok(p.trainedOk < p.total && p.mfa < p.total);
  assert.ok(evidenceCoverage(ws) > 50);
  assert.ok(overdue(ws, T).length > 0 && overdue(ws, T).length < 25);
  assert.equal(ws.agency.auditDate, addDays(T, 74));
});
