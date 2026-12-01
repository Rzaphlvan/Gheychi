"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Plus, Search, ShoppingBag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { products as seed } from "@/lib/data";
import { fa, toman } from "@/lib/utils";
import type { ProductDTO } from "@/lib/types";

export default function ProductsPage() {
  const [rows, setRows] = useState<ProductDTO[]>(seed);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("ALL");

  const categories = useMemo(() => ["ALL", ...Array.from(new Set(rows.map((p) => p.category)))], [rows]);
  const filtered = rows.filter((p) => (cat === "ALL" || p.category === cat) && (q ? p.name.includes(q) || p.brand.includes(q) : true));

  function adjustStock(id: string, delta: number) {
    setRows((prev) => prev.map((p) => (p.id === id ? { ...p, stock: Math.max(0, p.stock + delta) } : p)));
  }

  const stockValue = rows.reduce((s, p) => s + p.stock * p.priceToman, 0);
  const low = rows.filter((p) => p.isActive && p.stock <= 2).length;

  return (
    <div className="space-y-4" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-black">فروشگاه</h1>
          <p className="mt-1 text-[10px] text-muted-foreground">محصولات، موجودی و فروشگاه حضوری سلمانی.</p>
        </div>
        <Button size="sm"><Plus className="h-3.5 w-3.5" /> محصول جدید</Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-border/60 bg-card p-3.5 shadow-sm">
          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground"><ShoppingBag className="h-3.5 w-3.5" /> کل محصولات</div>
          <div className="mt-1 text-base font-black">{fa(rows.length)}</div>
        </div>
        <div className="rounded-2xl border border-border/60 bg-card p-3.5 shadow-sm">
          <div className="text-[10px] text-muted-foreground">ارزش موجودی</div>
          <div className="mt-1 text-base font-black">{toman(stockValue)}</div>
        </div>
        <div className={"rounded-2xl border p-3.5 shadow-sm " + (low ? "border-rose-200 bg-rose-50/50" : "border-border/60 bg-card")}>
          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground"><AlertTriangle className={"h-3.5 w-3.5 " + (low ? "text-rose-500" : "")} /> کم‌موجود</div>
          <div className="mt-1 text-base font-black">{fa(low)}</div>
        </div>
        <div className="rounded-2xl border border-border/60 bg-card p-3.5 shadow-sm">
          <div className="text-[10px] text-muted-foreground">غیرفعال</div>
          <div className="mt-1 text-base font-black">{fa(rows.filter((p) => !p.isActive).length)}</div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجوی محصول یا برند..." className="h-9 pr-9 text-[11px]" />
        </div>
        <Select value={cat} onChange={(e) => setCat(e.target.value)} className="h-9 w-[150px] text-[11px]">
          {categories.map((c) => <option key={c} value={c}>{c === "ALL" ? "همه دسته‌ها" : c}</option>)}
        </Select>
      </div>

      <div className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>محصول</TableHead>
              <TableHead>دسته</TableHead>
              <TableHead>قیمت</TableHead>
              <TableHead>موجودی</TableHead>
              <TableHead>وضعیت</TableHead>
              <TableHead>عملیات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((p) => (
              <TableRow key={p.id} className={p.stock <= 2 && p.isActive ? "bg-rose-50/40" : ""}>
                <TableCell>
                  <div className="text-[11px] font-medium">{p.name}</div>
                  <div className="text-[9px] text-muted-foreground">{p.brand}</div>
                </TableCell>
                <TableCell><Badge variant="outline">{p.category}</Badge></TableCell>
                <TableCell className="text-[10px] font-semibold">{toman(p.priceToman)}</TableCell>
                <TableCell>
                  <span className={"text-[11px] font-bold " + (p.stock <= 2 ? "text-rose-600" : "")}>{fa(p.stock)} عدد</span>
                </TableCell>
                <TableCell>
                  <Badge className={p.isActive ? "bg-emerald-50 text-emerald-700" : "bg-neutral-100 text-neutral-500"}>
                    {p.isActive ? "فعال" : "غیرفعال"}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <Button size="sm" variant="outline" className="h-7 px-2 text-[9px]" onClick={() => adjustStock(p.id, +1)}>+۱</Button>
                    <Button size="sm" variant="outline" className="h-7 px-2 text-[9px]" onClick={() => adjustStock(p.id, -1)}>−۱</Button>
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
