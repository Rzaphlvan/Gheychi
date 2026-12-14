"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Clock3, MapPin, Pencil, Phone, Plus, Scissors, Store } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/admin/PageHeader";
import { fa, toman } from "@/lib/utils";

type Branch = {
  id: string;
  salonId: string;
  name: string;
  address: string;
  phone: string;
  chairCount: number;
  isOpen: boolean;
  timezone?: string;
  pricing?: Record<string, unknown>;
};

type BranchForm = Pick<Branch, "id" | "name" | "address" | "phone" | "chairCount" | "isOpen">;

export default function BranchesPage() {
  const router = useRouter();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [bookings, setBookings] = useState<Array<{ branchId: string; price: number; discount: number }>>([]);
  const [active, setActive] = useState("");
  const [editing, setEditing] = useState<BranchForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const activeBranch = useMemo(() => branches.find((branch) => branch.id === active), [branches, active]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      const token = localStorage.getItem("tiyma_session") || "";
      const branch = localStorage.getItem("tiyma_branch") || "";
      try {
        const response = await fetch("/api/v1/platform", {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          cache: "no-store",
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "اطلاعات شعب بارگیری نشد.");
        if (!cancelled) {
          const nextBranches = (result.branches || []) as Branch[];
          setBranches(nextBranches);
          setBookings(result.bookings || []);
          const selected = nextBranches.find((item: Branch) => item.id === branch)?.id || nextBranches[0]?.id || "";
          setActive((current) => nextBranches.some((item: Branch) => item.id === current) ? current : selected);
          if (selected) localStorage.setItem("tiyma_branch", selected);
          setError("");
        }
      } catch (reason) {
        if (!cancelled) setError(reason instanceof Error ? reason.message : "اطلاعات شعب بارگیری نشد.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, []);

  function chooseBranch(branchId: string) {
    setActive(branchId);
    localStorage.setItem("tiyma_branch", branchId);
    window.dispatchEvent(new Event("tiyma:branch-change"));
  }

  async function saveBranch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const token = localStorage.getItem("tiyma_session") || "";
    try {
      const response = await fetch("/api/v1/platform", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), "x-branch-id": editing.id },
        body: JSON.stringify({
          type: "branchSettings",
          branchId: editing.id,
          name: String(form.get("name") || "").trim(),
          address: String(form.get("address") || "").trim(),
          phone: String(form.get("phone") || "").trim(),
          chairCount: Number(form.get("chairCount") || 1),
          isOpen: form.get("isOpen") === "true",
          pricing: branches.find((branch) => branch.id === editing.id)?.pricing || {},
          timezone: branches.find((branch) => branch.id === editing.id)?.timezone || "Asia/Tehran",
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "اطلاعات شعبه ذخیره نشد.");
      setBranches((current) => current.map((branch) => branch.id === editing.id ? {
        ...branch,
        name: String(form.get("name") || "").trim(),
        address: String(form.get("address") || "").trim(),
        phone: String(form.get("phone") || "").trim(),
        chairCount: Number(form.get("chairCount") || 1),
        isOpen: form.get("isOpen") === "true",
      } : branch));
      setEditing(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "اطلاعات شعبه ذخیره نشد.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4" dir="rtl">
      <PageHeader
        title="شعبه‌ها"
        description="روی هر کارت کلیک کنید تا آن شعبه برای کل پنل فعال شود. نام، نشانی، تلفن و وضعیت را همین‌جا ویرایش کنید."
        actions={
          <Button size="sm" onClick={() => router.push("/admin/platform?tab=branches")} title="فرم ثبت شعبه در تنظیمات پیشرفته است">
            <Plus className="h-3.5 w-3.5" /> شعبه جدید
          </Button>
        }
      />

      {error && <div role="alert" className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{error}</div>}
      {loading ? <div className="grid gap-3 lg:grid-cols-3">{[1, 2, 3].map((item) => <div key={item} className="h-64 animate-pulse rounded-2xl bg-muted" />)}</div>
        : branches.length === 0 ? <div className="rounded-2xl border border-border/60 bg-card p-8 text-center text-sm text-muted-foreground">برای این حساب شعبه‌ای در دسترس نیست.</div>
          : <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            {branches.map((branch) => {
              const branchBookings = bookings.filter((booking) => booking.branchId === branch.id);
              const revenue = branchBookings.reduce((sum, booking) => sum + Math.max(0, Number(booking.price || 0) - Number(booking.discount || 0)), 0);
              return <article key={branch.id} onClick={() => chooseBranch(branch.id)} className={`rounded-2xl border bg-card p-4 shadow-sm transition-all ${active === branch.id ? "border-primary ring-2 ring-primary/20" : "border-border/60 hover:border-primary/40"}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Store className="h-5 w-5" /></span>
                    <div><h3 className="text-[12px] font-bold">{branch.name}</h3><Badge className={`mt-1 ${branch.isOpen ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{branch.isOpen ? "باز" : "بسته"}</Badge></div>
                  </div>
                  {active === branch.id && <Badge variant="brass">شعبه فعال</Badge>}
                </div>
                <div className="mt-3 space-y-1.5 text-[10px] text-muted-foreground">
                  <p className="flex items-center gap-1.5"><MapPin className="h-3 w-3 shrink-0" />{branch.address || "نشانی ثبت نشده"}</p>
                  <p className="flex items-center gap-1.5"><Phone className="h-3 w-3 shrink-0" />{branch.phone ? fa(branch.phone) : "تلفن ثبت نشده"}</p>
                  <p className="flex items-center gap-1.5"><Scissors className="h-3 w-3 shrink-0" />{fa(branch.chairCount)} صندلی</p>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-center">
                  <div className="rounded-xl border border-border/50 py-2"><div className="text-[11px] font-bold">{fa(branchBookings.length)}</div><div className="text-[8px] text-muted-foreground">نوبت‌های بارگیری‌شده</div></div>
                  <div className="rounded-xl border border-border/50 py-2"><div className="text-[11px] font-bold">{toman(revenue)}</div><div className="text-[8px] text-muted-foreground">درآمد ثبت‌شده</div></div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Button size="sm" variant="outline" className="h-9 text-[10px]" onClick={(event) => { event.stopPropagation(); setEditing({ id: branch.id, name: branch.name, address: branch.address || "", phone: branch.phone || "", chairCount: branch.chairCount, isOpen: branch.isOpen }); }}><Pencil className="h-3.5 w-3.5" />ویرایش اطلاعات</Button>
                  <Button size="sm" variant="outline" className="h-9 text-[10px]" onClick={(event) => { event.stopPropagation(); router.push(`/admin/settings?salonId=${encodeURIComponent(branch.salonId)}`); }}><Clock3 className="h-3.5 w-3.5" />ساعت کاری</Button>
                </div>
              </article>;
            })}
          </div>}

      <Dialog open={editing !== null} onClose={() => { if (!saving) setEditing(null); }}>
        {editing && <>
          <DialogHeader><DialogTitle>ویرایش اطلاعات شعبه</DialogTitle><DialogDescription>نام، نشانی و وضعیت همین شعبه به‌روزرسانی می‌شود.</DialogDescription></DialogHeader>
          <form onSubmit={saveBranch} className="space-y-3" dir="rtl">
            <label className="block space-y-1 text-xs text-muted-foreground"><span>نام شعبه</span><Input name="name" defaultValue={editing.name} required minLength={2} /></label>
            <label className="block space-y-1 text-xs text-muted-foreground"><span>نشانی</span><Input name="address" defaultValue={editing.address} /></label>
            <label className="block space-y-1 text-xs text-muted-foreground"><span>تلفن</span><Input name="phone" defaultValue={editing.phone} dir="ltr" /></label>
            <label className="block space-y-1 text-xs text-muted-foreground"><span>تعداد صندلی</span><Input name="chairCount" type="number" min="1" defaultValue={String(editing.chairCount)} required /></label>
            <label className="block space-y-1 text-xs text-muted-foreground"><span>وضعیت شعبه</span><select name="isOpen" defaultValue={String(editing.isOpen)} className="h-11 w-full rounded-xl border border-border bg-card px-3 text-sm text-foreground"><option value="true">فعال و باز</option><option value="false">غیرفعال و بسته</option></select></label>
            <Button type="submit" className="w-full" disabled={saving}>{saving ? "در حال ذخیره…" : "ذخیره اطلاعات"}</Button>
          </form>
        </>}
      </Dialog>
    </div>
  );
}
