/**
 * Parse a non-negative decimal from user input (comma or dot as separator).
 * @param {string | number | undefined | null} raw
 * @returns {number} NaN if invalid or negative
 */
export function parseNonNegativeDecimal(raw) {
  if (raw === null || raw === undefined) return NaN;
  const s = String(raw).trim().replace(",", ".");
  if (s === "") return 0;
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0) return NaN;
  return n;
}

/**
 * Format amount for display (matches API numeric style reasonably).
 * @param {string | number} value
 */
export function formatMoney(value) {
  const n = typeof value === "string" ? Number(value.replace(",", ".")) : Number(value);
  if (!Number.isFinite(n)) return "—";
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 });
}
