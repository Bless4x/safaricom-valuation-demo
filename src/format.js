export const kes = (v, d = 2) => (v == null || Number.isNaN(v) ? '–' : v.toLocaleString('en-KE', { minimumFractionDigits: d, maximumFractionDigits: d }));

// KES millions -> "1,417.8bn"
export const bn = (v, d = 1) => (v == null ? '–' : `${(v / 1000).toLocaleString('en-KE', { minimumFractionDigits: d, maximumFractionDigits: d })}bn`);

export const pct = (v, d = 1) => (v == null ? '–' : `${(v * 100).toFixed(d)}%`);

export const signedPct = (v, d = 1) => (v == null ? '–' : `${v >= 0 ? '+' : '−'}${Math.abs(v * 100).toFixed(d)}%`);
