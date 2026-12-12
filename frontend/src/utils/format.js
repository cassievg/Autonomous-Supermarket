const toNum = (v) => Number(v) || 0;

export const fmtMoney = (v) =>
    `A$${toNum(v).toLocaleString('en-AU', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;

export const fmtInt = (v) =>
    Math.round(toNum(v)).toLocaleString('en-AU');

export const fmtDec = (v, digits = 2) =>
    toNum(v).toLocaleString('en-AU', {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits
    });

export const fmtPct = (v) => `${(toNum(v) * 100).toFixed(1)}%`;

export const safeDiv = (a, b) => (b ? toNum(a) / toNum(b) : 0);