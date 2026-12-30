# Safaricom PLC (NSE: SCOM) - interactive valuation (live demo)

**Independent student project, not investment advice.** Prices at the 29 Dec 2026 close.

Live: **https://blessedmasai-safaricom-valuation.vercel.app**

A one-page, interactive version of the sum-of-the-parts DCF in
[safaricom-equity-valuation](https://github.com/Bless4x/safaricom-equity-valuation). Move the
assumptions and the target price, upside, rating and football field update as you go:

- **WACC (Kenya)**, 12% to 22% (base 16.51%)
- **Terminal growth**, 3% to 9% (base 6.0%), always kept below the WACC
- **Kenya EBIT margin, FY2028-FY2031** (base 44.0%; FY2027 stays at guidance, 43.7%)
- **Kenya capex / revenue, FY2028-FY2031** (base 13.5%; FY2027 stays at guidance, KES 59.5bn)
- **Ethiopia treatment**: zero, bear, base or bull (equity floored at zero, Safaricom's 54.09% share)

The page also shows the bridge from enterprise value to price, the Kenya forecast on your
assumptions, where the WACC comes from (with one-click alternative country-risk treatments), and
every assumption with its reason. The base case is marked on each slider.

## Base case

| | |
|---|---|
| Target price | KES 32.33 |
| Current price | KES 33.55 |
| Upside | -3.6% |
| Rating | Hold (Buy above +15%, Sell below -10%) |
| WACC / terminal growth | 16.51% / 6.0% |
| Kenya enterprise value | KES 1,417.8bn |

## How the data is produced

The model lives in the core project. `python scripts/build_all.py --demo <this repo>` writes:

- `src/data/model.json`: the base inputs (FY2026 Kenya revenue, the H1 FY2027 actual cash flow,
  growth path, D&A and lease ratios, net debt, shares, associates, Ethiopia scenario values, WACC
  alternatives, the fixed football-field rows and the assumption register).
- `scripts/reference/expected.json`: the Python engine's answers for 900 slider combinations
  (5 WACCs x 5 growth rates x 3 margins x 3 capex levels x 4 Ethiopia cases).

`src/valuation.js` re-implements the Kenya DCF and the equity bridge in JavaScript. The page
recomputes only the Kenya DCF; Ethiopia's three scenarios, the comparables and the dividend model
come from the Python model at its base inputs.

## Parity check

`scripts/parity.mjs` runs the page's own functions against the Python reference for all 900 cases
and exits with code 1 if any value differs by more than 1e-9 (relative).

```
Cases: 900, values compared: 5402, tolerance 1e-9 (relative)
  kenya_ev       max rel diff 2.19e-16
  target_price   max rel diff 2.96e-16
  upside         max rel diff 2.22e-16
  dcf_low        max rel diff 3.00e-16
  dcf_high       max rel diff 2.43e-16
  base case: target KES 32.33 (python 32.33), HOLD
PARITY OK
```

## Run it

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # static site in dist/
npm run parity    # check the page's maths against Python
```

There is no backend. Vercel, or any static host, can serve `dist/` as it is.

## Stack

Vite 5, React 18 and Recharts, in plain JavaScript. No external fonts or trackers.

## Licence

MIT © 2026 Blessed Masai. Built by Blessed Masai · [Portfolio](https://blessedmasai.inkristdesigns.tech) · [GitHub](https://github.com/Bless4x/safaricom-equity-valuation)
