import test from "node:test";
import assert from "node:assert/strict";
import { answerOffline, findControls, contextSummary, KB } from "../src/lib/assistant.js";
import { makeDemo, emptyWorkspace } from "../src/lib/demo.js";
import { score } from "../src/lib/compliance.js";

const T = "2026-12-07";
const ws = makeDemo(T);

test("finds controls by id in several spellings", () => {
  for (const q of ["AC-2", "ac2", "explain ia-2 please", "what is SI-VS", "CM-NET"]) assert.equal(findControls(q).length, 1, q);
  assert.equal(findControls("IA 5")[0].id, "IA-5");
});

test("finds controls by topic", () => {
  assert.equal(findControls("media sanitization disposal")[0].id, "MP-6");
  assert.ok(findControls("fingerprint background check").some((c) => c.id === "PS-3"));
  assert.ok(findControls("visitor log").some((c) => c.id === "PE-8"));
});

test("answers score with the live number", () => {
  assert.match(answerOffline("What is my readiness score?", ws, T), new RegExp(`${score(ws)}%`));
});

test("answers overdue, priorities, people, install and privacy", () => {
  assert.match(answerOffline("what's overdue?", ws, T), /overdue item/);
  assert.match(answerOffline("What should we fix first?", ws, T), /high-priority gaps/);
  assert.match(answerOffline("how many staff are trained", ws, T), /Training current/);
  assert.match(answerOffline("how do I install on iphone", ws, T), /Add to Home Screen/);
  assert.match(answerOffline("where is data stored", ws, T), /on this device/);
  assert.match(answerOffline("is this FBI approved?", ws, T), /not\*\* made, approved or certified by the FBI/);
  assert.match(answerOffline("how to make the audit pack pdf", ws, T), /Save as PDF/);
});

test("explains a control with its status", () => {
  const a = answerOffline("Explain IA-2", ws, T);
  assert.match(a, /IA-2 – Multi-factor authentication/);
  assert.match(a, /Status: Implemented/);
});

test("empty workspace says nothing overdue except initial scan", () => {
  assert.match(answerOffline("overdue", emptyWorkspace(), T), /Nothing is overdue|overdue item/);
});

test("unknown questions get a helpful fallback", () => {
  assert.match(answerOffline("zzqx flibber", ws, T), /not sure/);
  assert.match(answerOffline("", ws, T), /CJISNest assistant/);
});

test("every knowledge-base answer renders without throwing", () => {
  for (const e of KB) { const a = typeof e.a === "function" ? e.a(ws, T) : e.a; assert.ok(a && a.length > 20, e.id); }
});

test("AI context summary has no staff names or evidence file names", () => {
  const s = contextSummary(ws, T);
  assert.match(s, /Readiness score/);
  assert.ok(!s.includes(".pdf"));
  for (const p of ws.people) assert.ok(!s.includes(p.name), `leaked ${p.name}`);
  assert.match(s, /staff training item/);
  assert.ok(s.length < 2500);
});
