import { pct } from '../format.js';

function Slider({ id, label, hint, value, base, min, max, step, onChange, digits = 1 }) {
  const basePos = ((base - min) / (max - min)) * 100;
  const atBase = Math.abs(value - base) < 1e-9;
  return (
    <div className="slider">
      <div className="slider-top">
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id} className="mono slider-value">
          {pct(value, digits)}
        </output>
      </div>
      <div className="slider-track-wrap">
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          aria-describedby={`${id}-hint`}
        />
        <span className="base-tick" style={{ left: `calc(${basePos}% + ${8 - basePos * 0.16}px)` }} aria-hidden="true" />
      </div>
      <p id={`${id}-hint`} className="slider-hint small muted">
        {hint} <span className={atBase ? 'base-chip on' : 'base-chip'}>base {pct(base, digits)}</span>
      </p>
    </div>
  );
}

const ETH_LABELS = {
  zero: 'Zero',
  bear: 'Bear',
  base: 'Base',
  bull: 'Bull',
};

export default function Controls({ state, base, model, onChange, onReset, isBase }) {
  const set = (k) => (v) => onChange({ ...state, [k]: v });
  return (
    <section className="card controls" aria-labelledby="controls-title">
      <div className="controls-head">
        <h2 id="controls-title">Your assumptions</h2>
        <button type="button" className="btn-reset" onClick={onReset} disabled={isBase}>
          Reset to base case
        </button>
      </div>
      <Slider id="wacc" label="WACC (Kenya)" hint="Discount rate for Kenya's cash flows." value={state.wacc} base={base.wacc} min={0.12} max={0.22} step={0.001} onChange={set('wacc')} digits={2} />
      <Slider id="g" label="Terminal growth" hint="Nominal KES growth for ever after FY2031." value={state.g} base={base.g} min={0.03} max={0.09} step={0.0025} onChange={set('g')} digits={2} />
      <Slider id="margin" label="Kenya EBIT margin, FY28-FY31" hint="FY27 stays at guidance (43.7%)." value={state.margin} base={base.margin} min={0.38} max={0.5} step={0.005} onChange={set('margin')} />
      <Slider id="capex" label="Kenya capex / revenue, FY28-FY31" hint="FY27 stays at guidance (KES 59.5bn)." value={state.capex} base={base.capex} min={0.1} max={0.17} step={0.0025} onChange={set('capex')} digits={2} />
      <fieldset className="seg">
        <legend>Ethiopia (54.09% owned)</legend>
        <div className="seg-row" role="radiogroup">
          {['zero', 'bear', 'base', 'bull'].map((k) => (
            <label key={k} className={state.eth === k ? 'seg-opt on' : 'seg-opt'}>
              <input type="radio" name="eth" value={k} checked={state.eth === k} onChange={() => set('eth')(k)} />
              {ETH_LABELS[k]}
              {k === base.eth && <span className="seg-base">base</span>}
            </label>
          ))}
        </div>
        <p className="small muted">
          Safaricom's share of Ethiopia's equity: KES {(model.ethiopia[state.eth].scom_share / 1000).toFixed(1)}bn. Equity is floored at zero
          (limited liability), so the bear and base cases add nothing.
        </p>
      </fieldset>
    </section>
  );
}
