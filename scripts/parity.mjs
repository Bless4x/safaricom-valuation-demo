// Parity check: the page's own JavaScript (src/valuation.js) against the Python engine.
//
//   node scripts/parity.mjs        (or: npm run parity)
//
// scripts/reference/expected.json is written by the core project
// (python scripts/build_all.py --demo <this folder>). It holds the Kenya EV,
// target price, upside, rating and DCF range that scomval/model.py computes for
// 900 slider positions: 5 WACCs x 5 terminal growth rates x 3 EBIT margins x
// 3 capex intensities x 4 Ethiopia treatments (including the base case).
//
// Exits 1 if any number differs by more than 1e-9 (relative) or a rating differs.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { value } from '../src/valuation.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const model = JSON.parse(readFileSync(join(root, 'src/data/model.json'), 'utf8'));
const ref = JSON.parse(readFileSync(join(root, 'scripts/reference/expected.json'), 'utf8'));
if (model.version !== ref.version) {
  console.error(`model.json (${model.version}) and expected.json (${ref.version}) differ: re-run the export.`);
  process.exit(1);
}

const TOL = 1e-9;
const fields = ['kenya_ev', 'target_price', 'upside', 'dcf_low', 'dcf_high'];
const js = { kenya_ev: 'ev', target_price: 'targetPrice', upside: 'upside', dcf_low: 'dcfLow', dcf_high: 'dcfHigh' };
const maxRel = Object.fromEntries(fields.map((f) => [f, 0]));
const failures = [];
let compared = 0;

for (const c of ref.cases) {
  const v = value(model, { wacc: c.wacc, g: c.g, margin: c.margin, capex: c.capex, eth: c.eth });
  const label = `wacc=${c.wacc.toFixed(4)} g=${c.g} margin=${c.margin} capex=${c.capex} eth=${c.eth}`;
  if (!v) {
    failures.push(`${label}: JS returned nothing`);
    continue;
  }
  for (const f of fields) {
    const a = v[js[f]];
    const e = c[f];
    const rel = Math.abs(a - e) / Math.max(1, Math.abs(e));
    maxRel[f] = Math.max(maxRel[f], rel);
    compared++;
    if (!(rel <= TOL)) failures.push(`${label} ${f}: python ${e}, js ${a}`);
  }
  compared++;
  if (v.rating !== c.rating) failures.push(`${label} rating: python ${c.rating}, js ${v.rating}`);
}

const base = model.base;
const b = value(model, { wacc: base.wacc, g: base.g, margin: base.margin, capex: base.capex, eth: base.eth });
compared += 2;
if (Math.abs(b.targetPrice - base.target_price) > TOL) failures.push(`base target price: python ${base.target_price}, js ${b.targetPrice}`);
if (b.rating !== base.rating) failures.push(`base rating: python ${base.rating}, js ${b.rating}`);

console.log(`Cases: ${ref.cases.length}, values compared: ${compared}, tolerance ${TOL} (relative)`);
for (const f of fields) console.log(`  ${f.padEnd(14)} max rel diff ${maxRel[f].toExponential(2)}`);
console.log(`  base case: target KES ${b.targetPrice.toFixed(2)} (python ${base.target_price.toFixed(2)}), ${b.rating}`);
if (failures.length) {
  console.error(`PARITY FAILED: ${failures.length} mismatches`);
  for (const f of failures.slice(0, 20)) console.error('  ' + f);
  process.exit(1);
}
console.log('PARITY OK');
