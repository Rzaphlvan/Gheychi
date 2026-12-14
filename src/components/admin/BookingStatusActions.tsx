"use client";

import { useEffect, useState } from "react";
import { Check, Clock3, UserCheck, X } from "lucide-react";
import { cn, STATUS_META } from "@/lib/utils";
import type { BookingStatus } from "@/lib/types";
import { MagicHoldButton } from "@/components/admin/MagicHoldButton";

const NEXT: Partial<Record<BookingStatus, { status: BookingStatus; label: string }[]>> = {
  PENDING: [{ status: "CONFIRMED", label: "تأیید" }, { status: "CANCELED", label: "لغو" }],
  CONFIRMED: [{ status: "IN_CHAIR", label: "شروع" }, { status: "CANCELED", label: "لغو" }],
  IN_CHAIR: [{ status: "DONE", label: "پایان" }, { status: "CANCELED", label: "لغو" }]
};
export function BookingStatusActions({ id, status, onChange, branchId }: { id: string; status: BookingStatus; branchId?: string; onChange?: (id: string, next: BookingStatus) => void }) {
  const [current, setCurrent] = useState(status);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const meta = STATUS_META[current];
  const badgeTone: Record<string, string> = {
    PENDING: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-200",
    CONFIRMED: "border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-400/20 dark:bg-sky-400/10 dark:text-sky-200",
    IN_CHAIR: "border-violet-200 bg-violet-50 text-violet-800 dark:border-violet-400/20 dark:bg-violet-400/10 dark:text-violet-200",
    DONE: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-200",
    CANCELED: "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-400/20 dark:bg-rose-400/10 dark:text-rose-200",
    NO_SHOW: "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-400/20 dark:bg-slate-400/10 dark:text-slate-200"
  };
  useEffect(() => setCurrent(status), [status]);
  const actions = NEXT[current] ?? [];
  const primaryAction = actions.find((action) => action.status !== "CANCELED");
  const cancelAction = actions.find((action) => action.status === "CANCELED");
  async function set(next: BookingStatus): Promise<boolean> {
    setBusy(true); setError("");
    try {
      const token = localStorage.getItem("tiyma_session") || "";
      const activeBranch = branchId || localStorage.getItem("tiyma_branch") || "";
      const response = await fetch("/api/v1/bookings", { method: "PATCH", headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(activeBranch ? { "x-branch-id": activeBranch } : {}) }, body: JSON.stringify({ id, status: next }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "تغییر وضعیت انجام نشد.");
      setCurrent(next); onChange?.(id, next); return true;
    } catch (e) { setError(e instanceof Error ? e.message : "تغییر وضعیت انجام نشد."); return false; }
    finally { setBusy(false); }
  }
  return <div className="flex min-w-[220px] flex-wrap items-center justify-between gap-x-3 gap-y-2" title={error || undefined}>
    <span className={cn("inline-flex min-h-8 items-center rounded-full border px-3 text-[11px] font-semibold transition-colors duration-300", badgeTone[current] || meta.badge)}>{meta.label}</span>
    {(primaryAction || cancelAction) ? <div className="flex flex-wrap items-center justify-end gap-2">
      {cancelAction ? <MagicHoldButton
        key={cancelAction.status}
        disabled={busy}
        busy={busy}
        size="compact"
        holdLabel="برای لغو نگه دارید"
        actionLabel="لغو نوبت"
        variant="danger"
        onConfirm={() => set(cancelAction.status)}
        className="min-w-[88px] rounded-xl border-rose-200 bg-rose-50 px-3 text-[12px] text-rose-700 shadow-none hover:bg-rose-100 dark:border-rose-400/25 dark:bg-rose-400/10 dark:text-rose-200"
      ><X className="h-3.5 w-3.5" aria-hidden="true" />لغو</MagicHoldButton> : null}
      {primaryAction ? <MagicHoldButton
        key={primaryAction.status}
        disabled={busy}
        busy={busy}
        size="compact"
        holdLabel="برای تغییر وضعیت نگه دارید"
        actionLabel={`${primaryAction.label} نوبت`}
        variant={primaryAction.status === "DONE" ? "success" : primaryAction.status === "CONFIRMED" ? "primary" : "neutral"}
        onConfirm={() => set(primaryAction.status)}
        className="min-w-[112px] px-4 text-[12px]"
      >
        {primaryAction.status === "DONE" && <Check className="h-3.5 w-3.5" aria-hidden="true"/>}{primaryAction.status === "IN_CHAIR" && <UserCheck className="h-3.5 w-3.5" aria-hidden="true"/>}{primaryAction.status === "CONFIRMED" && <Clock3 className="h-3.5 w-3.5" aria-hidden="true"/>}{primaryAction.label}
      </MagicHoldButton> : null}
    </div> : null}
    {error && <span role="alert" className="basis-full text-[11px] text-destructive">{error}</span>}
  </div>;
}
