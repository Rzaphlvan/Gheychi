"use client";

import { FormEvent, useState } from "react";
import { CalendarPlus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Dialog, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { JalaliDateTimePicker } from "@/components/admin/JalaliDateTimePicker";
import { MagicHoldButton } from "@/components/admin/MagicHoldButton";

type Option = { id: string; name: string; priceToman?: number };
type Slot = { startMin: number; available: boolean; priceToman?: number };

export function NewBookingDialog({ onCreated }: { onCreated?: (name: string) => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [services, setServices] = useState<Option[]>([]);
  const [barbers, setBarbers] = useState<Option[]>([]);
  const [branches, setBranches] = useState<Option[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [branchId, setBranchId] = useState("branch_tehran");
  const [date, setDate] = useState("");

  async function show() {
    setError("");
    setOpen(true);
    setDate(tehranToday());
    try {
      const token = localStorage.getItem("tiyma_session") || "";
      const meResponse = await fetch("/api/v1/me", { headers: token ? { Authorization: `Bearer ${token}` } : {}, cache: "no-store" });
      if (!meResponse.ok) throw new Error("نشست معتبر نیست. دوباره وارد شوید.");
      const me = await meResponse.json();
      const currentBranch = String(me.branchId || me.branches?.[0]?.id || "");
      if (!currentBranch) throw new Error("برای این حساب شعبه فعالی ثبت نشده است.");
      setBranchId(currentBranch);
      localStorage.setItem("tiyma_branch", currentBranch);
      const response = await fetch(`/api/v1/catalog?branchId=${encodeURIComponent(currentBranch)}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "فهرست خدمات بارگیری نشد.");
      setServices(data.services || []);
      setBarbers(data.barbers || []);
      setBranches(data.branches || []);
      setSlots([]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "فهرست خدمات بارگیری نشد.");
    }
  }

  async function loadSlots(form: HTMLFormElement | null, selectedDate?: string) {
    if (!form) return;
    const values = new FormData(form);
    const date = selectedDate || String(values.get("date") || "");
    const barberId = String(values.get("barberId") || "");
    const serviceId = String(values.get("serviceId") || "");
    if (!date || !barberId || !serviceId) {
      setSlots([]);
      return;
    }
    try {
      const token = localStorage.getItem("tiyma_session") || "";
      const response = await fetch(
        `/api/v1/availability?branchId=${encodeURIComponent(branchId)}&barberId=${encodeURIComponent(barberId)}&serviceId=${encodeURIComponent(serviceId)}&date=${encodeURIComponent(date)}`,
        { headers: token ? { Authorization: `Bearer ${token}` } : {} }
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "زمان‌های آزاد بارگیری نشدند.");
      setSlots(data.slots || []);
      if (data.closed) setError(data.reason || "این شعبه در این روز تعطیل است.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "زمان‌های آزاد بارگیری نشدند.");
      setSlots([]);
    }
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const payload = {
      branchId,
      barberId: form.get("barberId"),
      serviceId: form.get("serviceId"),
      date: form.get("date"),
      startMin: timeMinutes(String(form.get("time"))),
      customerName: form.get("customerName"),
      phone: form.get("phone"),
      note: form.get("note"),
      source: "WALK_IN"
    };
    try {
      const token = localStorage.getItem("tiyma_session") || "";
      const response = await fetch("/api/v1/bookings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          "x-branch-id": branchId
        },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "رزرو ثبت نشد.");
      onCreated?.(String(form.get("customerName")));
      setOpen(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "رزرو ثبت نشد.");
    } finally {
      setBusy(false);
    }
  }

  async function changeBranch(nextBranch: string) {
    setBranchId(nextBranch);
    setSlots([]);
    try {
      const token = localStorage.getItem("tiyma_session") || "";
      const response = await fetch(`/api/v1/catalog?branchId=${encodeURIComponent(nextBranch)}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "فهرست به‌روز نشد.");
      setServices(data.services || []);
      setBarbers(data.barbers || []);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "فهرست به‌روز نشد.");
    }
  }

  return (
    <>
      <Button size="sm" variant="brass" onClick={() => void show()}>
        <Plus className="h-4 w-4" aria-hidden="true" />
        نوبت جدید
      </Button>

      <Dialog open={open} onClose={() => setOpen(false)}>
        <DialogHeader>
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brass/15 text-brass-deep dark:text-brass-light">
            <CalendarPlus className="h-5 w-5" aria-hidden="true" />
          </span>
          <DialogTitle className="mt-3">ثبت نوبت حضوری</DialogTitle>
          <DialogDescription>نوبت را برای مشتری ثبت کنید؛ زمان‌های آزاد از برنامه‌ی شعبه خوانده می‌شود.</DialogDescription>
        </DialogHeader>

        <form id="new-booking-form" onSubmit={create} className="grid gap-3 sm:grid-cols-2">
          <Field label="شعبه">
            <Select value={branchId} onChange={(event) => void changeBranch(event.target.value)}>
              {branches.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </Select>
          </Field>

          <Field label="خدمت">
            <Select
              name="serviceId"
              required
              onChange={(event) => {
                setSlots([]);
                const form = event.currentTarget.form;
                if (form) void loadSlots(form);
              }}
            >
              {services.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}{item.priceToman ? ` · ${item.priceToman.toLocaleString("fa-IR")}` : ""}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="آرایشگر">
            <Select
              name="barberId"
              required
              onChange={(event) => {
                setSlots([]);
                const form = event.currentTarget.form;
                if (form) void loadSlots(form);
              }}
            >
              {barbers.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </Select>
          </Field>

          <Field label="تاریخ">
            <JalaliDateTimePicker
              mode="date"
              dateName="date"
              date={date}
              blockHolidays
              onDateChange={(nextDate) => {
                setDate(nextDate);
                setSlots([]);
                const form = document.getElementById("new-booking-form") as HTMLFormElement | null;
                void loadSlots(form, nextDate);
              }}
            />
          </Field>

          <Field label="زمان آزاد">
            <Select name="time" required disabled={!slots.some((slot) => slot.available)}>
              {slots.filter((slot) => slot.available).map((slot) => (
                <option key={slot.startMin} value={minutesTime(slot.startMin)}>
                  {minutesTime(slot.startMin)}{slot.priceToman ? ` · ${slot.priceToman.toLocaleString("fa-IR")}` : ""}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="نام مشتری">
            <Input name="customerName" required minLength={2} autoComplete="name" />
          </Field>

          <Field label="شماره همراه">
            <Input name="phone" required inputMode="tel" autoComplete="tel" pattern="\\+?[0-9]{10,15}" dir="ltr" />
          </Field>

          <Field label="یادداشت" className="sm:col-span-2">
            <Input name="note" placeholder="اختیاری" />
          </Field>

          {error ? (
            <p role="alert" className="rounded-xl border border-destructive/20 bg-destructive/10 px-3.5 py-2.5 text-xs leading-6 text-destructive sm:col-span-2">
              {error}
            </p>
          ) : null}

          <div className="flex justify-end gap-2 pt-1 sm:col-span-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>انصراف</Button>
            <MagicHoldButton
              busy={busy}
              disabled={!date || !slots.some((slot) => slot.available)}
              holdLabel="برای ثبت نوبت نگه دارید"
              actionLabel="ثبت رزرو جدید"
              onConfirm={() => {
                const form = document.getElementById("new-booking-form") as HTMLFormElement | null;
                if (!form?.reportValidity()) return false;
                form?.requestSubmit();
                return true;
              }}
            >
              ثبت نوبت
            </MagicHoldButton>
          </div>
        </form>
      </Dialog>
    </>
  );
}

function Field({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={`space-y-1.5 ${className || ""}`}>
      <span className="block text-xs font-semibold text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

function timeMinutes(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}
function minutesTime(value: number) {
  return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
}
function tehranToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date());
}
