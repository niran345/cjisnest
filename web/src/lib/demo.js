// Fictional demo agency so the app looks alive on first run. Every name here is invented.
import { CONTROLS } from "../data/controls.js";
import { addDays } from "./compliance.js";

const IMPLEMENTED = ["AG-1", "AG-4", "AT-1", "AT-2", "AT-4", "IR-1", "IR-4", "AU-1", "AU-2", "AU-3", "AU-11", "AC-2", "AC-3", "AC-7", "AC-8", "AC-11", "AC-17", "IA-2", "IA-4", "IA-5", "CM-3", "CM-8", "MP-2", "MP-4", "MP-6", "PE-2", "PE-3", "PE-5", "PE-8", "SC-7", "SC-8", "SC-13", "SC-28", "PS-3", "PS-4", "PS-5", "MD-1", "MD-2", "SI-2", "SI-3", "SI-VS", "MA-2", "PL-2", "PL-4", "PL-POL", "CP-9", "RA-5", "CA-2"];
const IN_PROGRESS = ["AG-2", "AG-5", "AT-3", "IR-2", "AU-6", "AC-6", "IA-8", "IA-12", "CM-2", "CM-NET", "MP-5", "SC-CLOUD", "PS-7", "MD-3", "SA-9", "SI-4", "MA-4", "CP-2", "RA-3", "CA-5", "CA-7"];
const NA = ["AC-18"];

const OWNERS = ["Lt. Dana Reyes (LASO)", "Sam Patel (City IT)", "Sgt. Mark Olsen", "Jordan Lee (Records)"];
const NOTES = {
  "SI-VS": "Quarterly authenticated scans with the county's scanner. Criticals fixed within 15 days.",
  "IA-2": "Authenticator app + hardware keys for dispatch. 100% of CJI users enrolled.",
  "CM-NET": "Diagram drafted. Needs the new MDT cellular path and encryption points added.",
  "SC-CLOUD": "Email and RMS vendor both claim CJIS compliance. Collect their documentation and key management details.",
  "AG-2": "RMS vendor addendum signed. Waiting on the body-camera storage vendor.",
};

export function makeDemo(today) {
  const controls = {};
  CONTROLS.forEach((c, i) => {
    const status = IMPLEMENTED.includes(c.id) ? "implemented" : IN_PROGRESS.includes(c.id) ? "in_progress" : NA.includes(c.id) ? "na" : "not_started";
    const st = { status, owner: OWNERS[i % OWNERS.length], note: NOTES[c.id] || "" };
    if (status === "implemented") {
      // Most reviews are current; a few are deliberately overdue so the demo shows real work.
      const cycle = c.every || 365;
      const late = ["PE-8", "CP-9", "AC-2"].includes(c.id);
      st.reviewed = addDays(today, late ? -(cycle + 9 + (i % 20)) : -Math.max(3, Math.round(((i * 37) % 100) / 100 * (cycle - 10))));
      st.evidence = i % 4 === 3 ? [] : [{ id: `ev-${c.id}`, name: `${c.id} ${c.tip || "evidence"}.pdf`.replace(/[\\/:*?"<>|]/g, "-"), added: st.reviewed, size: 120000 + i * 997 }];
    }
    if (status === "in_progress") st.due = addDays(today, ((i * 11) % 75) - 12);
    if (status === "not_started" && c.pri === "high") st.due = addDays(today, 30 + (i % 4) * 15);
    controls[c.id] = st;
  });

  const ppl = [
    ["Chief Alan Brooks", "Security personnel (LASO / ISO)", -300, true, true],
    ["Lt. Dana Reyes", "Security personnel (LASO / ISO)", -120, true, true],
    ["Sgt. Mark Olsen", "Privileged user", -340, true, true],
    ["Ofc. Priya Nair", "General user", -40, true, true],
    ["Ofc. Luis Ortega", "General user", -380, true, true],
    ["Ofc. Kim Tran", "General user", -200, true, false],
    ["Disp. Rachel Hughes", "General user", -355, true, true],
    ["Disp. Tom Becker", "General user", -15, true, true],
    ["Jordan Lee", "General user", -250, true, true],
    ["Sam Patel", "Privileged user", -90, true, true],
    ["Avery Collins (Janitorial)", "All personnel (unescorted access)", -410, false, false],
    ["Ofc. Nina Shah", "General user", null, false, true],
  ];
  const people = ppl.map(([name, role, tr, fp, mfa], i) => ({
    id: `P${i + 1}`, name, role, active: true,
    start: addDays(today, -400 + i * 30),
    trained: tr === null ? "" : addDays(today, tr),
    fingerprint: fp ? addDays(today, -420 + i * 20) : "",
    mfa,
  }));

  const scans = [
    { id: "S1", date: addDays(today, -268), tool: "County Nessus", critical: 3, high: 11, fixed: true },
    { id: "S2", date: addDays(today, -178), tool: "County Nessus", critical: 1, high: 7, fixed: true },
    { id: "S3", date: addDays(today, -84), tool: "County Nessus", critical: 0, high: 4, fixed: false },
  ];
  const incidents = [
    { id: "INC-1", date: addDays(today, -61), title: "Phishing email reported by dispatcher", severity: "Low", status: "Closed", reportedToCSA: true },
    { id: "INC-2", date: addDays(today, -9), title: "Patrol laptop left unlocked in vehicle", severity: "Medium", status: "Open", reportedToCSA: false },
  ];
  const vendors = [
    { id: "V1", name: "Northwind RMS (records system)", service: "Hosted records management", addendum: true, reviewed: addDays(today, -200) },
    { id: "V2", name: "BlueLine Body-Cam Cloud", service: "Video evidence storage", addendum: false, reviewed: "" },
    { id: "V3", name: "Riverbend City IT", service: "Network & desktops (MCA)", addendum: true, reviewed: addDays(today, -380) },
  ];

  return {
    version: 1,
    demo: true,
    agency: { name: "Riverbend Police Department (Demo)", ori: "XX0000000", state: "Demo State", laso: "Lt. Dana Reyes", auditDate: addDays(today, 74) },
    controls, people, scans, incidents, vendors,
    activity: [{ at: today, text: "Demo workspace created" }],
  };
}

export function emptyWorkspace(name = "My Agency") {
  return { version: 1, demo: false, agency: { name, ori: "", state: "", laso: "", auditDate: "" }, controls: {}, people: [], scans: [], incidents: [], vendors: [], activity: [] };
}
