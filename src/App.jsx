import { useEffect, useMemo, useState } from 'react';
import model from './data/model.json';
import { value } from './valuation.js';
import { bn, kes, pct, signedPct } from './format.js';
import Controls from './components/Controls.jsx';
import FootballField from './components/FootballField.jsx';

const REPO = 'https://github.com/Bless4x/safaricom-equity-valuation';
const NOTE = `${REPO}/blob/main/reports/Safaricom_Equity_Research_Note.pdf`;
const XLSX = `${REPO}/blob/main/models/Safaricom_Valuation_Model.xlsx`;
const PORTFOLIO = 'https://blessedmasai.inkristdesigns.tech';

const BASE = {
  wacc: model.base.wacc,
  g: model.base.g,
  margin: model.base.margin,
  capex: model.base.capex,
  eth: model.base.eth,
};

const SHORT = {
  'Trading comps (EV/EBITDA, fwd P/E)': 'Trading comps',
  'Dividend discount (Ke ±1pp, g ±1pp)': 'Dividend model',
  '52-week trading range': '52-week range',
  'Published analyst targets': 'Analyst targets',
};

function useNarrow(px = 640) {
  const q = `(max-width: ${px}px)`;
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const f = () => setNarrow(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, [q]);
  return narrow;
}

function same(a, b) {
  return Math.abs(a.wacc - b.wacc) < 1e-9 && Math.abs(a.g - b.g) < 1e-9 && Math.abs(a.margin - b.margin) < 1e-9 && Math.abs(a.capex - b.capex) < 1e-9 && a.eth === b.eth;
}

function Headline({ v, isBase }) {
  if (!v) {
    return (
      <section className="card hero hero-error" aria-live="polite">
        <p className="hero-label">Target price</p>
        <p className="hero-value">–</p>
        <p>WACC must be higher than terminal growth, or the terminal value is infinite. Lower growth or raise WACC.</p>
      </section>
    );
  }
  const cls = v.rating === 'BUY' ? 'pill buy' : v.rating === 'SELL' ? 'pill sell' : 'pill hold';
  return (
    <section className="card hero" aria-live="polite" aria-atomic="true">
      <div className="hero-main">
        <div>
          <p className="hero-label">{isBase ? 'Base-case target price' : 'Target price on your assumptions'}</p>
          <p className="hero-value mono">
            <span className="hero-ccy">KES</span> {kes(v.targetPrice)}
          </p>
        </div>
        <div className="hero-side">
          <span className={cls}>{v.rating}</span>
          <p className="mono hero-up">{signedPct(v.upside)} vs KES {kes(model.share_price)}</p>
        </div>
      </div>
      <dl className="hero-stats">
        <div>
          <dt>Base case</dt>
          <dd className="mono">
            KES {kes(model.base.target_price)} · {model.base.rating}
          </dd>
        </div>
        <div>
          <dt>Kenya EV</dt>
          <dd className="mono">KES {bn(v.ev)}</dd>
        </div>
        <div>
          <dt>Terminal value share</dt>
          <dd className="mono">{pct(v.pvTv / v.ev)}</dd>
        </div>
        <div>
          <dt>DCF range (±1pp)</dt>
          <dd className="mono">
            {kes(v.dcfLow)} – {kes(v.dcfHigh)}
          </dd>
        </div>
      </dl>
      <p className="small muted rule">Rating rule: Buy above +15% upside, Sell below −10%, otherwise Hold.</p>
    </section>
  );
}

function Bridge({ v }) {
  if (!v) return null;
  const rows = [
    ['Kenya enterprise value (DCF)', bn(v.ev), ''],
    ['less Kenya net debt (incl. leases, licence payable)', `(${bn(model.kenya_net_debt)})`, ''],
    ["plus Safaricom's share of Ethiopia equity", bn(v.ethShare), ''],
    ['plus associates & joint venture (book)', bn(model.associates), ''],
    ['= Equity value', bn(v.equity), 'strong'],
    ['÷ shares in issue', `${(model.shares_m / 1000).toFixed(2)}bn`, ''],
    ['= Target price per share', `KES ${kes(v.targetPrice)}`, 'strong'],
  ];
  return (
    <section className="card" aria-labelledby="bridge-title">
      <h2 id="bridge-title">From enterprise value to price</h2>
      <table className="tbl">
        <tbody>
          {rows.map(([a, b, c]) => (
            <tr key={a} className={c}>
              <th scope="row">{a}</th>
              <td className="mono">{b}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="small muted">
        Net debt is at 30 Sep 2026 (latest balance sheet), so only cash flows from 1 Oct 2026 count: the H2 FY2027 flow is the full-year forecast less the
        actual first half.
      </p>
    </section>
  );
}

function Forecast({ v }) {
  if (!v) return null;
  return (
    <section className="card" aria-labelledby="fc-title">
      <h2 id="fc-title">Kenya forecast on your assumptions</h2>
      <div className="tbl-scroll">
        <table className="tbl num">
          <thead>
            <tr>
              <th scope="col">KES bn</th>
              {v.rows.map((r) => (
                <th scope="col" key={r.year}>
                  {r.year}E
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Revenue</th>
              {v.rows.map((r) => (
                <td key={r.year}>{(r.revenue / 1000).toFixed(1)}</td>
              ))}
            </tr>
            <tr>
              <th scope="row">EBIT margin</th>
              {v.rows.map((r) => (
                <td key={r.year}>{pct(r.ebitMargin)}</td>
              ))}
            </tr>
            <tr>
              <th scope="row">EBIT</th>
              {v.rows.map((r) => (
                <td key={r.year}>{(r.ebit / 1000).toFixed(1)}</td>
              ))}
            </tr>
            <tr>
              <th scope="row">Capex</th>
              {v.rows.map((r) => (
                <td key={r.year}>{(r.capex / 1000).toFixed(1)}</td>
              ))}
            </tr>
            <tr className="strong">
              <th scope="row">FCFF</th>
              {v.rows.map((r) => (
                <td key={r.year}>{(r.fcff / 1000).toFixed(1)}</td>
              ))}
            </tr>
            <tr>
              <th scope="row">FCFF counted</th>
              {v.flows.map((f, i) => (
                <td key={i}>{(f / 1000).toFixed(1)}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="small muted">
        FCFF = EBIT × (1 − 30%) + D&amp;A − capex − new leases. Revenue growth runs 10.5% → 6.5% (FY27 anchored to the H1 run-rate). "FCFF counted" for FY2027
        is the second half only.
      </p>
    </section>
  );
}

function WaccPanel({ onApply, current }) {
  const w = model.wacc_build;
  return (
    <section className="card" aria-labelledby="wacc-title">
      <h2 id="wacc-title">Where the 16.5% WACC comes from</h2>
      <p>
        Cost of equity = (KES 10-year yield {pct(w.rf, 2)} − Kenya default spread {pct(w.default_spread, 2)}) + beta {w.beta.toFixed(2)} × (mature ERP{' '}
        {pct(w.mature_erp, 2)} + Kenya country premium {pct(w.crp, 2)}) = <strong className="mono">{pct(model.base.ke, 2)}</strong>. Debt costs{' '}
        {pct(w.kd, 2)} before tax (Safaricom's 2025 green bond). Weights at market value: {pct(w.we)} equity, {pct(w.wd)} debt.
      </p>
      <p className="small muted">
        A Kenyan shilling bond yield already prices Kenya's default risk, so adding the full country premium on top of it counts that risk twice. Try the other
        treatments:
      </p>
      <ul className="alt-list">
        {model.wacc_alternatives.map((a) => (
          <li key={a.method}>
            <button type="button" className={Math.abs(current - a.wacc) < 1e-9 ? 'alt on' : 'alt'} onClick={() => onApply(a.wacc)} disabled={a.wacc > 0.22}>
              <span className="mono">{pct(a.wacc, 2)}</span>
              <span>{a.label.replace('BASE: ', 'Base: ')}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Assumptions() {
  return (
    <section className="card" aria-labelledby="as-title">
      <h2 id="as-title">Every assumption, and why</h2>
      <div className="as-list">
        {model.assumptions.map((a) => (
          <details key={a.group + a.label}>
            <summary>
              <span className="as-group">{a.group}</span> {a.label}: <span className="mono">{a.value}</span>
            </summary>
            <p className="small">{a.basis}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export default function App() {
  const [state, setState] = useState(BASE);
  const narrow = useNarrow();
  const v = useMemo(() => value(model, state), [state]);
  const isBase = same(state, BASE);

  const rows = useMemo(() => {
    const live = v
      ? [
          { label: 'DCF (WACC ±1pp, g ±1pp)', short: 'DCF ±1pp', range: [v.dcfLow, v.dcfHigh], mark: v.targetPrice, live: true },
          { label: 'Ethiopia: zero → bull', short: 'Ethiopia', range: [v.ethZero, v.ethBull], mark: v.targetPrice, live: true, note: 'Your Kenya DCF with Ethiopia valued from zero to the bull case' },
        ]
      : [];
    const fixed = model.football_fixed.map((r) => ({ label: r.label, short: SHORT[r.label] || r.label, range: [r.low, r.high], mark: r.mark, live: false }));
    fixed[fixed.length - 1].note = 'Rock IB 38.25 to consensus high 53.00; tick = consensus mean 45.21';
    return [...live, ...fixed];
  }, [v]);

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <div className="demo-banner">Independent student project, not investment advice · Prices at the 29 Dec 2026 close</div>
      <header className="site-header">
        <div className="container header-inner">
          <p className="eyebrow">Equity valuation · NSE: SCOM · Kenya</p>
          <h1>What is Safaricom worth?</h1>
          <p className="lead">
            A sum-of-the-parts DCF of Safaricom PLC: Kenya valued on its cash flows, Ethiopia valued separately as an option. Move the assumptions and the target
            price, rating and football field update. The base case is a <strong>Hold at KES {kes(model.base.target_price)}</strong>, {signedPct(model.base.upside)}{' '}
            against KES {kes(model.share_price)}.
          </p>
          <nav className="header-links" aria-label="Project links">
            <a href={NOTE} target="_blank" rel="noreferrer">
              Research note (PDF)
            </a>
            <a href={XLSX} target="_blank" rel="noreferrer">
              Excel model
            </a>
            <a href={REPO} target="_blank" rel="noreferrer">
              Code on GitHub
            </a>
          </nav>
        </div>
      </header>

      <main id="main" className="container layout">
        <aside className="side">
          <Controls state={state} base={BASE} model={model} onChange={setState} onReset={() => setState(BASE)} isBase={isBase} />
        </aside>
        <div className="content">
          <Headline v={v} isBase={isBase} />
          <section className="card" aria-labelledby="ff-title">
            <h2 id="ff-title">Football field</h2>
            {v && <FootballField rows={rows} price={model.share_price} target={v.targetPrice} baseTarget={model.base.target_price} narrow={narrow} />}
          </section>
          <Bridge v={v} />
          <Forecast v={v} />
          <WaccPanel current={state.wacc} onApply={(w) => setState({ ...state, wacc: w })} />
          <Assumptions />
          <section className="card note" aria-labelledby="limits-title">
            <h2 id="limits-title">Read this before you quote a number</h2>
            <ul className="small">
              <li>The page recomputes only the Kenya DCF. Ethiopia's three scenarios, the comparables and the dividend model come from the Python model at its base inputs.</li>
              <li>The JavaScript here is checked against the Python model for 900 slider positions (npm run parity).</li>
              <li>Forecasts exclude IAS 29 hyperinflation accounting, as Safaricom's guidance does. Historical figures are from Safaricom's published results.</li>
              <li>Analyst targets are shown for context only. This is an independent student project, not investment advice.</li>
            </ul>
          </section>
        </div>
      </main>

      <footer className="footer">
        <div className="container footer-inner">
          <div>
            <p className="footer-name">
              Built by Blessed Masai · <a href={PORTFOLIO}>blessedmasai.inkristdesigns.tech</a>
            </p>
            <p className="muted small">Model: Python (Excel model with live formulas). Page: React + Recharts.</p>
          </div>
          <p className="small footer-links">
            <a href={REPO} target="_blank" rel="noreferrer">
              GitHub: safaricom-equity-valuation
            </a>
            <span aria-hidden="true"> · </span>
            <a href={NOTE} target="_blank" rel="noreferrer">
              Research note
            </a>
            <span aria-hidden="true"> · </span>
            <span className="muted">{model.disclaimer}</span>
          </p>
        </div>
      </footer>
    </>
  );
}
