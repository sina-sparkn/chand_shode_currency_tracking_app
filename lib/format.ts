const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

export function normalizeNumericInput(raw: string): string {
  let out = "";
  for (const ch of raw) {
    const pIdx = PERSIAN_DIGITS.indexOf(ch);
    if (pIdx !== -1) {
      out += String(pIdx);
      continue;
    }
    const aIdx = ARABIC_DIGITS.indexOf(ch);
    if (aIdx !== -1) {
      out += String(aIdx);
      continue;
    }
    if (ch === "٫") {
      out += ".";
      continue;
    }
    if (ch === "," || ch === "٬" || ch === " " || ch === "\u00a0") {
      continue;
    }
    out += ch;
  }
  return out.trim();
}

export function parseConverterAmount(raw: string): number | null {
  const normalized = normalizeNumericInput(raw);
  if (!normalized || !/^\d*(\.\d*)?$/.test(normalized) || normalized === ".") {
    return null;
  }
  const n = Number(normalized);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export function formatPrice(price: number, padDecimals = false): string {
  if (!Number.isFinite(price) || price === 0) return "0";

  const abs = Math.abs(price);
  if (abs < 0.01) {
    // Use 4 significant digits without scientific notation (e.g. SHIB 0.000003217).
    const fixed = abs.toPrecision(4);
    const expanded = Number(fixed)
      .toFixed(12)
      .replace(/\.?0+$/, "");
    return price < 0 ? `-${expanded}` : expanded;
  }

  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: padDecimals && abs >= 1 ? 2 : 0,
    maximumFractionDigits: abs < 1 ? 6 : 2,
  }).format(price);
}
