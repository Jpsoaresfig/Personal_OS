export const CURRENCIES = ["EUR", "BRL", "USD", "GBP", "CHF"] as const;

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export async function getExchangeRate(
  from: string,
  to: string
): Promise<number | null> {
  const base = from.trim().toUpperCase();
  const quote = to.trim().toUpperCase();
  if (base === quote) return 1;

  try {
    const res = await fetch(
      `https://api.frankfurter.app/latest?base=${base}&symbols=${quote}`,
      {
        signal: AbortSignal.timeout(8000),
        cache: "no-store",
      }
    );
    if (res.ok) {
      const data = (await res.json()) as { rates?: Record<string, number> };
      const rate = data.rates?.[quote];
      if (typeof rate === "number" && rate > 0) return rate;
    }
  } catch {
    // fall through to the backup provider
  }

  try {
    const res = await fetch(`https://open.er-api.com/v6/latest/${base}`, {
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (res.ok) {
      const data = (await res.json()) as { rates?: Record<string, number> };
      const rate = data.rates?.[quote];
      if (typeof rate === "number" && rate > 0) return rate;
    }
  } catch {
    // ignore and report failure
  }

  return null;
}
