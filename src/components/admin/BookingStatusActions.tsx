"use client";

import { useState } from "react";
import { Check, Clock3, UserCheck, X } from "lucide-react";
import { cn, STATUS_META } from "@/lib/utils";
import type { BookingStatus } from "@/lib/types";

const NEXT: Partial<Record<BookingStatus, { status: BookingStatus; label: string }[]>> = {
  PENDING: [{ status: "CONFIRMED", label: "تأیید" }, { status: "CANCELED", label: "لغو" }],
  CONFIRMED: [{ status: "IN_CHAIR", label: "شروع" }, { status: "NO_SHOW", label: "نیامد" }, { status: "CANCELED", label: "لغو" }],
  IN_CHAIR: [{ status: "DONE", label: "پایان" }, { status: "CANCELED", label: "لغو" }]
};
export function BookingStatusActions({ id, status, onChange, branchId }: { id: string; status: BookingStatus; branchId?: string; onChange?: (id: string, next: BookingStatus) => void }) {
  const [current, setCurrent] = useState(status);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const meta = STATUS_META[current];
  async function set(next: BookingStatus) {
    setBusy(true); setError("");
    try {
      const token = localStorage.getItem("gheychi_session") || "";
      const activeBranch = branchId || localStorage.getItem("gheychi_branch") || "";
      const response = await fetch("/api/v1/bookings", { method: "PATCH", headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(activeBranch ? { "x-branch-id": activeBranch } : {}) }, body: JSON.stringify({ id, status: next }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "تغییر وضعیت انجام نشد.");
      setCurrent(next); onChange?.(id, next);
    } catch (e) { setError(e instanceof Error ? e.message : "تغییر وضعیت انجام نشد."); }
    finally { setBusy(false); }
  }
  return <div className="flex flex-wrap items-center gap-1" title={error || undefined}>
    <span className={cn("rounded-full px-2 py-0.5 text-[8px] font-medium", meta.badge)}>{meta.label}</span>
    {(NEXT[current] ?? []).map((action) => <button key={action.status} type="button" disabled={busy} onClick={() => void set(action.status)} title={action.label} className={cn("flex h-6 items-center gap-0.5 rounded-lg border border-border/60 px-1.5 text-[8px] text-muted-foreground transition-colors hover:bg-muted disabled:opacity-50", action.status === "DONE" && "border-emerald-200 text-emerald-600 hover:bg-emerald-50", action.status === "CANCELED" && "border-rose-200 text-rose-600 hover:bg-rose-50")}>
      {action.status === "DONE" && <Check className="h-2.5 w-2.5"/>}{action.status === "IN_CHAIR" && <UserCheck className="h-2.5 w-2.5"/>}{action.status === "CONFIRMED" && <Clock3 className="h-2.5 w-2.5"/>}{action.status === "CANCELED" && <X className="h-2.5 w-2.5"/>}{action.label}
    </button>)}{error && <span className="text-[8px] text-destructive">{error}</span>}
  </div>;
}
