"use client";

import { useState } from "react";
import { Gift, Megaphone, Plus, Send, Ticket, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { coupons as seed, customers } from "@/lib/data";
import { fa, formatJalali, toman } from "@/lib/utils";
import type { CouponDTO } from "@/lib/types";

export default function MarketingPage() {
  const [rows, setRows] = useState<CouponDTO[]>(seed);
  const [msg, setMsg] = useState("");
  const [audience, setAudience] = useState("ALL");
  const [toast, setToast] = useState<string | null>(null);

  const audienceCount =
    audience === "ALL" ? customers.length :
    audience === "GOLD" ? customers.filter((c) => c.tier === "GOLD" || c.tier === "VIP").length :
    audience === "INACTIVE" ? customers.filter((c) => c.visits <= 3).length :
    customers.filter((c) => c.marketingOptIn).length;

  function send() {
    setToast(`پیامک تبلیغاتی برای ${fa(audienceCount)} نفر ارسال شد ✓`);
    setMsg("");
    setTimeout(() => setToast(null), 2200);
  }

  return (
    <div className="space-y-4" dir="rtl">
      <div>
        <h1 className="text-lg font-black">کمپین و کد تخفیف</h1>
        <p className="mt-1 text-[10px] text-muted-foreground">برای ساعت‌های خلوت مشتری جذب کنید و مشتریان قدیمی را برگردانید.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
          <h2 className="flex items-center gap-1.5 text-sm font-bold"><Megaphone className="h-4 w-4 text-primary" /> کمپین پیامکی</h2>
          <div className="mt-3 space-y-3">
            <div>
              <label className="mb-1 block text-[10px] text-muted-foreground">گیرندگان</label>
              <Select value={audience} onChange={(e) => setAudience(e.target.value)}>
                <option value="ALL">همه مشتریان</option>
                <option value="GOLD">طلایی و ویژه</option>
                <option value="INACTIVE">مشتریان غیرفعال</option>
                <option value="OPTIN">موافقت‌کنندگان با تبلیغات</option>
              </Select>
              <p className="mt-1 text-[9px] text-muted-foreground">{fa(audienceCount)} نفر هدف این کمپین هستند.</p>
            </div>
            <div>
              <label className="mb-1 block text-[10px] text-muted-foreground">متن پیامک</label>
              <Textarea value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="مثلا: دوشنبه‌ها ۲۰٪ تخفیف فید! کد: FIDEMONDAY" />
            </div>
            <div className="flex items-center justify-between rounded-xl bg-muted/50 px-3 py-2.5 text-[10px]">
              <span className="text-muted-foreground">تخمین هزینه پیامک</span>
              <span className="font-semibold">{toman(audienceCount * 900)}</span>
            </div>
            <Button className="w-full" onClick={send} disabled={!msg.trim()}>
              <Send className="h-3.5 w-3.5" /> ارسال کمپین
            </Button>
          </div>
        </div>

        <div className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
          <h2 className="flex items-center gap-1.5 text-sm font-bold"><Gift className="h-4 w-4 text-primary" /> ایجاد کد تخفیف</h2>
          <div className="mt-3 space-y-3">
            <div>
              <label className="mb-1 block text-[10px] text-muted-foreground">کد</label>
              <Input placeholder="مثلا GH1403" className="font-mono" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[10px] text-muted-foreground">نوع</label>
                <Select>
                  <option value="PERCENT">درصدی</option>
                  <option value="AMOUNT">مبلغ ثابت</option>
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-[10px] text-muted-foreground">مقدار</label>
                <Input type="number" placeholder="مثلا ۱۵" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[10px] text-muted-foreground">سقف استفاده</label>
                <Input type="number" placeholder="مثلا ۱۰۰" />
              </div>
              <div>
                <label className="mb-1 block text-[10px] text-muted-foreground">تاریخ انقضا</label>
                <Input type="date" />
              </div>
            </div>
            <Button variant="brass" className="w-full"><Plus className="h-3.5 w-3.5" /> ایجاد کد تخفیف</Button>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
        <h2 className="flex items-center gap-1.5 text-sm font-bold"><Ticket className="h-4 w-4 text-primary" /> کدهای تخفیف</h2>
        <div className="mt-3">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>کد</TableHead>
                <TableHead>مقدار</TableHead>
                <TableHead>استفاده</TableHead>
                <TableHead>انقضا</TableHead>
                <TableHead>وضعیت</TableHead>
                <TableHead>عملیات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((c) => (
                <TableRow key={c.id} className={!c.isActive ? "opacity-50" : ""}>
                  <TableCell className="font-mono text-[11px] font-bold">{c.code}</TableCell>
                  <TableCell className="text-[10px]">{c.type === "PERCENT" ? fa(c.value) + "٪" : toman(c.value)}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-primary/80" style={{ width: `${Math.min(100, (c.usedCount / c.maxUsage) * 100)}%` }} />
                      </div>
                      <span className="text-[9px] text-muted-foreground">{fa(c.usedCount)}/{fa(c.maxUsage)}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-[9px] text-muted-foreground">{formatJalali(c.expiresAt, { withYear: false })}</TableCell>
                  <TableCell>
                    <Badge className={c.isActive ? "bg-emerald-50 text-emerald-700" : "bg-neutral-100 text-neutral-500"}>
                      {c.isActive ? "فعال" : "منقضی"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-[9px] text-rose-500" onClick={() => setRows((prev) => prev.filter((x) => x.id !== c.id))}>
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-2xl bg-primary px-5 py-3 text-xs text-primary-foreground shadow-soft animate-pop">
          {toast}
        </div>
      )}
    </div>
  );
}
