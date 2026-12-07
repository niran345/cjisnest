// Regenerates backend/src/main/resources/controls.json from web/src/data/controls.js
import fs from "node:fs";
import { CONTROLS, FAMILIES, POLICY_VERSION } from "../web/src/data/controls.js";
const out = new URL("../backend/src/main/resources/controls.json", import.meta.url);
fs.writeFileSync(out, JSON.stringify({ policy: POLICY_VERSION, families: FAMILIES, controls: CONTROLS }, null, 1));
console.log(`wrote ${CONTROLS.length} controls`);
