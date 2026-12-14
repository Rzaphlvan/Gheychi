/**
 * Pure money helpers. No database, no framework: easy to test and reuse.
 * All amounts are whole Toman integers, the unit used by the ledger.
 */

export type LedgerRow = {
  kind: string;
  amount: number | string;
  status?: string | null;
  barber_id?: string | null;
  branch_id?: string | null;
  created_at?: string | null;
};

export type ExpenseRow = { amount: number | string; expense_date?: string | null; branch_id?: string | null };

export type Summary = {
  revenue: number;
  refunded: number;
  netRevenue: number;
  commission: number;
  rent: number;
  expenses: number;
  netProfit: number;
  outstandingCommission: number;
  outstandingRent: number;
};

/** Whole, non-negative Toman. Rejects NaN, fractions and unsafe numbers. */
export function money(value: unknown): number {
  const amount = typeof value === "number" ? value : Number(String(value ?? "").trim());
  if (!Number.isFinite(amount)) return 0;
  const rounded = Math.round(amount);
  if (!Number.isSafeInteger(rounded) || rounded < 0) return 0;
  return rounded;
}

export function percentOf(gross: number, percent: number): number {
  const value = Math.max(0, Math.min(100, Number(percent) || 0));
  return Math.round(money(gross) * value / 100);
}

export function isRefundedStatus(status?: string | null) {
  return status === "REFUNDED" || status === "REFUND_DUE";
}

/** Revenue counts only money that the salon actually keeps. */
export function isCollectedRevenue(row: LedgerRow) {
  return row.kind === "SERVICE_REVENUE" && !isRefundedStatus(row.status);
}

export function totalRevenue(rows: LedgerRow[]): number {
  return rows.reduce((sum, row) => isCollectedRevenue(row) ? sum + money(row.amount) : sum, 0);
}

export function totalRefunds(rows: LedgerRow[]): number {
  return rows.reduce((sum, row) => row.kind === "SERVICE_REVENUE" && isRefundedStatus(row.status) ? sum + money(row.amount) : sum, 0);
}

export function totalOfKind(rows: LedgerRow[], kind: string): number {
  return rows.reduce((sum, row) => row.kind === kind ? sum + money(row.amount) : sum, 0);
}

export function totalOutstanding(rows: LedgerRow[], kind: string): number {
  return rows.reduce((sum, row) => row.kind === kind && row.status === "DUE" ? sum + money(row.amount) : sum, 0);
}

export function summarize(rows: LedgerRow[], expenses: ExpenseRow[] = []): Summary {
  const revenue = totalRevenue(rows);
  const refunded = totalRefunds(rows);
  const commission = totalOfKind(rows, "BARBER_COMMISSION");
  const rent = totalOfKind(rows, "FIXED_RENT");
  const expenseTotal = expenses.reduce((sum, row) => sum + money(row.amount), 0);
  return {
    revenue,
    refunded,
    netRevenue: revenue - refunded,
    commission,
    rent,
    expenses: expenseTotal,
    netProfit: revenue - refunded - commission - rent - expenseTotal,
    outstandingCommission: totalOutstanding(rows, "BARBER_COMMISSION"),
    outstandingRent: totalOutstanding(rows, "FIXED_RENT")
  };
}

export type Terms = {
  barberPercent?: number;
  sourcePercent?: Record<string, number>;
  servicePercent?: Record<string, number>;
  tiers?: Array<{ threshold: number; percent: number }>;
};

/**
 * Commission for one service. `priorIncome` must be the barber income inside
 * the same contract period, not all-time income.
 */
export function computeCommission(gross: number, source: string, serviceId: string, terms: Terms | null | undefined, priorIncome = 0): number {
  const safe = terms && typeof terms === "object" ? terms : {};
  const channel = String(source || "").toUpperCase();
  const sourcePercent = safe.sourcePercent?.[channel] ?? safe.sourcePercent?.[source] ?? safe.barberPercent ?? 50;
  const service = safe.servicePercent?.[serviceId];
  const tiers = Array.isArray(safe.tiers)
    ? safe.tiers.slice().sort((a, b) => Number(a.threshold) - Number(b.threshold))
    : [];
  const tier = tiers.filter((item) => money(priorIncome) >= money(item.threshold)).at(-1);
  const percent = Math.max(0, Math.min(100, Number(service ?? tier?.percent ?? sourcePercent)));
  return percentOf(gross, percent);
}

export type PeriodKey = "today" | "week" | "month" | "custom";

export function periodRange(key: PeriodKey, today: string, from?: string, to?: string): { from: string; to: string } {
  if (key === "custom" && from && to) return { from: from <= to ? from : to, to: from <= to ? to : from };
  if (key === "today") return { from: today, to: today };
  if (key === "week") {
    const date = new Date(`${today}T12:00:00Z`);
    const day = (date.getUTCDay() + 1) % 7;
    const start = new Date(date.getTime() - day * 86400000);
    return { from: start.toISOString().slice(0, 10), to: today };
  }
  return { from: `${today.slice(0, 7)}-01`, to: today };
}

export function inRange(value: string | null | undefined, range: { from: string; to: string }) {
  const day = String(value || "").slice(0, 10);
  return !!day && day >= range.from && day <= range.to;
}
