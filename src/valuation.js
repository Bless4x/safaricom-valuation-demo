// The Kenya DCF and sum-of-the-parts bridge, in plain JavaScript.
//
// This is a line-by-line port of scomval/model.py (kenya_forecast, kenya_h1_fcff,
// dcf_value, per_share) in the core project. scripts/parity.mjs checks it against
// target prices computed by Python for 900 slider positions.
//
// Money is KES millions; rates are decimals (0.165 = 16.5%).

export const ETH_OPTIONS = ['zero', 'bear', 'base', 'bull'];

export function kenyaForecast(m, margin, capex) {
  const k = m.kenya;
  const t = m.tax_rate;
  const rows = [];
  let prev = k.rev_fy26;
  for (let i = 0; i < 5; i++) {
    const rev = prev * (1 + k.rev_growth[i]);
    const ebitMargin = i === 0 ? k.ebit_margin[0] : margin;
    const ebit = rev * ebitMargin;
    const da = rev * k.da_pct;
    const cap = i === 0 ? k.capex_fy27 : rev * capex;
    const lease = rev * k.lease_pct;
    const dnwc = k.nwc_pct * (rev - prev);
    const tax = ebit * t;
    const nopat = ebit - tax;
    const fcff = nopat + da - cap - lease - dnwc;
    rows.push({ year: `FY${2027 + i}`, revenue: rev, ebitMargin, ebit, da, ebitda: ebit + da, capex: cap, lease, fcff });
    prev = rev;
  }
  return rows;
}

export function h1Fcff(m) {
  const h = m.kenya.h1;
  return h.ebit * (1 - m.tax_rate) + (h.ebitda - h.ebit) - h.capex - h.revenue * m.kenya.lease_pct;
}

function periods(m) {
  const first = m.first_period_mid;
  const p = [first, first + 0.75, first + 0.75 + 1, first + 0.75 + 2, first + 0.75 + 3];
  return { p, tp: p[4] + 0.5 };
}

export function kenyaEv(m, wacc, g, margin, capex) {
  if (!(wacc > g)) return null;
  const rows = kenyaForecast(m, margin, capex);
  const flows = [rows[0].fcff - h1Fcff(m), ...rows.slice(1).map((r) => r.fcff)];
  const { p, tp } = periods(m);
  let sumPv = 0;
  const pv = flows.map((f, i) => {
    const v = f * (1 + wacc) ** -p[i];
    sumPv += v;
    return v;
  });
  const tv = rows[4].fcff * (1 + g) / (wacc - g);
  const pvTv = tv * (1 + wacc) ** -tp;
  return { rows, flows, pv, sumPv, tv, pvTv, ev: sumPv + pvTv };
}

export function perShare(m, ev, ethShare) {
  return (ev - m.kenya_net_debt + m.associates + ethShare) / m.shares_m;
}

export function rating(m, upside) {
  if (upside > m.buy_above) return 'BUY';
  if (upside < m.sell_below) return 'SELL';
  return 'HOLD';
}

export function value(m, { wacc, g, margin, capex, eth }) {
  const k = kenyaEv(m, wacc, g, margin, capex);
  if (!k) return null;
  const ethShare = m.ethiopia[eth].scom_share;
  const targetPrice = perShare(m, k.ev, ethShare);
  const upside = targetPrice / m.share_price - 1;
  const inner = [];
  for (const dw of [-0.01, 0, 0.01]) {
    for (const dg of [-0.01, 0, 0.01]) {
      const kk = kenyaEv(m, wacc + dw, g + dg, margin, capex);
      if (kk) inner.push(perShare(m, kk.ev, ethShare));
    }
  }
  return {
    ...k,
    ethShare,
    kenyaEquity: k.ev - m.kenya_net_debt,
    equity: k.ev - m.kenya_net_debt + m.associates + ethShare,
    targetPrice,
    upside,
    rating: rating(m, upside),
    dcfLow: Math.min(...inner),
    dcfHigh: Math.max(...inner),
    ethZero: perShare(m, k.ev, 0),
    ethBull: perShare(m, k.ev, m.ethiopia.bull.scom_share),
  };
}
