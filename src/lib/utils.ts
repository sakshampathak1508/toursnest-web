export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

export function formatMoney(amountMinor: number, currency = "INR") {
  const value = amountMinor / 100;
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

export function majorToMinor(major: string | number): number {
  const n = typeof major === "number" ? major : Number.parseFloat(major);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100);
}
