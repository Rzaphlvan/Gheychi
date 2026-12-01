"use client";

import { useMemo, useState } from "react";
import { Gift, Search, Star, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { customers } from "@/lib/data";
import { fa, formatJalali, TIER_META, toman } from "@/lib/utils";

export default function CustomersPage() {
  const [q, setQ] = useState("");
  const [tier, setTier] = useState("ALL");

  const rows = useMemo(
    () =>
      customers
        .filter((c) => (tier === "ALL" ? true : c.tier === tier))
        .filter((c) => (q ? c.name.includes(q) || c.phone.includes(q) : true))
        .sort((a, b) => b.totalSpentToman - a.totalSpentToman),
    [q, tier]
  );

  const totalSpent = rows.reduce((s, c) => s + c.totalSpentToman, 0);
  const totalWallet = rows.reduce((s, c) => s + c.walletToman, 0);

  return (
    <div className="space-y-4" dir="rtl">
      <div>
        <h1 className="text-lg font-black">مشتریان و باشگاه</h1>
        <p className="mt-1 text-[10px] text-muted-foreground">باشگاه مشتریان، امتیازها، کیف پول و سطح‌بندی وفاداری.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-border/60 bg-card p-3.5 shadow-sm">
          <div className="text-base font-black">{fa(rows.length)}</div>
          <div className="mt-0.5 text-[10px] text-muted-foreground">کل مشتریان</div>
        </div>
        <div className="rounded-2xl border border-border/60 bg-card p-3.5 shadow-sm">
          <div className="text-base font-black">{toman(totalSpent)}</div>
          <div className="mt-0.5 text-[10px] text-muted-foreground">مجموع خرید</div>
        </div>
        <div className="rounded-2xl border border-border/60 bg-card p-3.5 shadow-sm">
          <div className="text-base font-black">{toman(totalWallet)}</div>
          <div className="mt-0.5 text-[10px] text-muted-foreground">مانده کیف پول</div>
        </div>
        <div className="rounded-2xl border border-border/60 bg-card p-3.5 shadow-sm">
          <div className="text-base font-black">{fa(customers.filter((c) => c.tier === "VIP" || c.tier === "GOLD").length)}</div>
          <div className="mt-0.5 text-[10px] text-muted-foreground">مشتری طلایی و ویژه</div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجوی نام یا موبایل..." className="h-9 pr-9 text-[11px]" />
        </div>
        <Select value={tier} onChange={(e) => setTier(e.target.value)} className="h-9 w-[140px] text-[11px]">
          <option value="ALL">همه سطوح</option>
          <option value="VIP">ویژه</option>
          <option value="GOLD">طلایی</option>
          <option value="SILVER">نقره‌ای</option>
          <option value="BRONZE">برنزی</option>
        </Select>
      </div>

      <div className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>مشتری</TableHead>
              <TableHead>سطح</TableHead>
              <TableHead>تعداد مراجعه</TableHead>
              <TableHead>مجموع خرید</TableHead>
              <TableHead>امتیاز</TableHead>
              <TableHead>کیف پول</TableHead>
              <TableHead>آرایشگر مورد علاقه</TableHead>
              <TableHead>آخرین مراجعه</TableHead>
              <TableHead>عملیات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((c) => (
              <TableRow key={c.id}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brass-soft text-[10px] font-bold text-brass-deep">{c.name.slice(0, 1)}</span>
                    <div>
                      <div className="text-[11px] font-medium">{c.name}</div>
                      <div className="text-[9px] text-muted-foreground">{fa(c.phone)}</div>
                    </div>
                  </div>
                </TableCell>
                <TableCell><Badge className={TIER_META[c.tier].badge}>{TIER_META[c.tier].label}</Badge></TableCell>
                <TableCell className="text-[11px]">{fa(c.visits)} بار</TableCell>
                <TableCell className="text-[10px] font-semibold">{toman(c.totalSpentToman)}</TableCell>
                <TableCell>
                  <span className="flex items-center gap-1 text-[10px] text-amber-600"><Star className="h-3 w-3 fill-current" /> {fa(c.points)}</span>
                </TableCell>
                <TableCell className="text-[10px]">{c.walletToman ? toman(c.walletToman) : "—"}</TableCell>
                <TableCell className="text-[10px]">{c.favoriteBarber ?? "—"}</TableCell>
                <TableCell className="text-[9px] text-muted-foreground">{c.lastVisit ? formatJalali(c.lastVisit, { withYear: false }) : "—"}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <Button size="sm" variant="outline" className="h-7 px-2 text-[9px]"><Wallet className="h-3 w-3" /> شارژ</Button>
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-[9px]"><Gift className="h-3 w-3" /> جایزه</Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
