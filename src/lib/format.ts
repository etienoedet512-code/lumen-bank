export function formatMoney(cents: number, opts: { signed?: boolean; currency?: string } = {}) {
  const { signed = false, currency = "USD" } = opts;
  const value = Math.abs(cents) / 100;
  const body = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(value);
  if (!signed) return body;
  return cents < 0 ? `-${body}` : `+${body}`;
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatShortDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function maskAccount(value: string) {
  return value.length > 4 ? `•••• ${value.slice(-4)}` : value;
}

export const CATEGORY_META: Record<string, { icon: string; color: string }> = {
  Income: { icon: "💼", color: "#34d399" },
  Deposit: { icon: "⬇️", color: "#2dd4bf" },
  Housing: { icon: "🏠", color: "#60a5fa" },
  Groceries: { icon: "🛒", color: "#f59e0b" },
  Dining: { icon: "🍽️", color: "#fb7185" },
  Transport: { icon: "🚕", color: "#a78bfa" },
  Shopping: { icon: "🛍️", color: "#f472b6" },
  Utilities: { icon: "⚡", color: "#38bdf8" },
  Subscriptions: { icon: "📺", color: "#c084fc" },
  Health: { icon: "💊", color: "#4ade80" },
  Travel: { icon: "✈️", color: "#22d3ee" },
  Transfer: { icon: "🔁", color: "#94a3b8" },
};

export function categoryMeta(category: string) {
  return CATEGORY_META[category] ?? { icon: "•", color: "#94a3b8" };
}
