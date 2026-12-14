"use client";

import { FormEvent, Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle, ArrowDownToLine, Building2, CalendarDays, Check, CircleDollarSign, Clock3, FileClock, Plus, RefreshCw, Scissors, ShieldCheck, Users, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { JalaliDateTimePicker } from "@/components/admin/JalaliDateTimePicker";
import { fa, todayIso, toman } from "@/lib/utils";

type Platform = {
  organizations: any[]; salons: any[]; branches: any[]; users: any[]; barbers: any[];
  services: any[]; customers: any[]; contracts: any[]; schedules: any[]; holidays: any[];
  leaves: any[]; bookings: any[];
};
type Finance = { totals: any; ledger: any[]; expenses: any[]; settlements: any[]; wallets: any[]; rentDue?: any[] };
type Tab = "overview" | "organizations" | "branches" | "team" | "services" | "contracts" | "schedule" | "bookings" | "customers" | "finance" | "reports";
const tabs: { id: Tab; title: string; icon: any }[] = [
  { id: "overview", title: "نمای کلی", icon: Building2 }, { id: "organizations", title: "مجموعه و سالن", icon: Building2 },
  { id: "branches", title: "شعب و قیمت", icon: Building2 }, { id: "team", title: "نقش‌ها و تیم", icon: Users },
  { id: "services", title: "خدمات", icon: Scissors }, { id: "contracts", title: "قراردادها", icon: FileClock },
  { id: "schedule", title: "تقویم و برنامه", icon: CalendarDays }, { id: "finance", title: "ثبت هزینه و تسویه", icon: Wallet },
];
const weekdays = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"].map((label, value) => ({ label, value }));
const digits = (value: unknown) => new Intl.NumberFormat("fa-IR").format(Number(value || 0));
const dateFa = (value?: string) => value ? new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeZone: "Asia/Tehran" }).format(new Date(`${value.slice(0, 10)}T12:00:00+03:30`)) : "—";
const dateTimeFa = (value?: string) => value ? new Intl.DateTimeFormat("fa-IR", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Tehran" }).format(new Date(value)) : "—";

export default function PlatformAdminPage() {
  return <Suspense fallback={<div dir="rtl" className="space-y-4"><div className="h-7 w-52 animate-pulse rounded-lg bg-muted"/><div className="h-80 animate-pulse rounded-2xl bg-muted"/></div>}><PlatformAdminContent/></Suspense>;
}

function PlatformAdminContent() {
  const params = useSearchParams();
  const requested = params.get("tab") as Tab | null;
  const [tab, setTab] = useState<Tab>(tabs.some((t) => t.id === requested) ? requested! : "overview");
  const [data, setData] = useState<Platform | null>(null);
  const [finance, setFinance] = useState<Finance | null>(null);
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [branchId, setBranchId] = useState("");

  const request = useCallback(async (url: string, options: RequestInit = {}) => {
    const token = typeof window === "undefined" ? "" : localStorage.getItem("tiyma_session") || "";
    const response = await fetch(url, { ...options, headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(branchId ? { "x-branch-id": branchId } : {}), ...(options.headers || {}) } });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(json.error || "ارتباط با سرور انجام نشد.");
    return json;
  }, [branchId]);
  const refresh = useCallback(async (showLoader = false) => {
    if (showLoader) setLoading(true);
    try {
      const [platform, financeData, reportData] = await Promise.all([
        request("/api/v1/platform"), request(`/api/v1/finance${branchId ? `?branchId=${branchId}` : ""}`), request(`/api/v1/reports${branchId ? `?branchId=${branchId}` : ""}`),
      ]);
      setData(platform); setFinance(financeData); setReport(reportData);
      if (!branchId && platform.branches?.length) setBranchId(platform.branches[0].id);
      setError("");
    } catch (e: any) { setError(e.message || "اطلاعات بارگیری نشد."); }
    finally { setLoading(false); }
  }, [request, branchId]);
  useEffect(() => { void refresh(true); }, [refresh]);
  useEffect(() => { if (requested && tabs.some((t) => t.id === requested)) setTab(requested); }, [requested]);

  async function post(url: string, body: unknown): Promise<boolean> {
    setBusy(true); setError(""); setMessage("");
    try { await request(url, { method: "POST", body: JSON.stringify(body) }); setMessage("تغییرات با موفقیت ذخیره شد."); await refresh(); return true; }
    catch (e: any) { setError(e.message || "ذخیره انجام نشد."); return false; }
    finally { setBusy(false); }
  }
  async function patchBooking(id: string, status: string, extra: Record<string, unknown> = {}) {
    setBusy(true); setError("");
    try { await request("/api/v1/bookings", { method: "PATCH", body: JSON.stringify({ id, status, ...extra }) }); setMessage("وضعیت نوبت به‌روزرسانی شد."); await refresh(); }
    catch (e: any) { setError(e.message || "وضعیت نوبت تغییر نکرد."); }
    finally { setBusy(false); }
  }
  function formSubmit(endpoint: string, build: (values: Record<string, string>) => any) {
    return (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget).entries()) as Record<string, string>; const form = event.currentTarget; void post(endpoint, build(values)).then((saved) => { if (saved) form.reset(); }); };
  }

  if (loading && !data) return <div dir="rtl" className="space-y-4"><div className="h-7 w-52 animate-pulse rounded-lg bg-muted"/><div className="grid gap-3 md:grid-cols-3">{[1,2,3].map((x) => <div key={x} className="h-28 animate-pulse rounded-2xl bg-muted"/>)}</div><div className="h-80 animate-pulse rounded-2xl bg-muted"/></div>;

  return <div className="space-y-4" dir="rtl">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-xl font-black">تنظیمات پیشرفته</h1><p className="mt-1 max-w-2xl text-xs leading-6 text-muted-foreground">فقط کارهایی که صفحه‌ی جای دیگری ندارند: ثبت مجموعه، سالن، شعبه، عضو تیم، قرارداد و قیمت اختصاصی. نوبت، مشتری، گزارش و درآمد جای خودشان را دارند.</p></div>
      <div className="flex flex-wrap items-center gap-2"><select aria-label="شعبه فعال" value={branchId} onChange={(e) => setBranchId(e.target.value)} className="h-10 max-w-52 rounded-xl border border-border bg-card px-3 text-xs">{data?.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select><Button size="sm" variant="outline" onClick={() => void refresh(true)} disabled={loading}><RefreshCw className="h-3.5 w-3.5"/> تازه‌سازی</Button></div>
    </div>
    {error && <div role="alert" className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0"/>{error}<a href="/login?tab=staff" className="underline">ورود دوباره</a></div>}
    {message && <div role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">{message}</div>}
    <nav className="no-scrollbar flex gap-1 overflow-x-auto rounded-2xl border border-border/60 bg-card p-1.5" aria-label="بخش‌های مدیریت">{tabs.map(({id,title,icon:Icon}) => <button key={id} type="button" onClick={() => setTab(id)} className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-[11px] transition-colors ${tab===id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}><Icon className="h-3.5 w-3.5"/>{title}</button>)}</nav>
    {tab === "overview" && <Overview data={data} finance={finance} report={report} onTab={setTab}/>}
    {tab === "organizations" && <section className="grid gap-4 xl:grid-cols-2"><EntityForm title="مجموعه جدید" submit={formSubmit("/api/v1/platform", (v) => ({type:"organization",name:v.name}))} busy={busy} fields={[{name:"name",label:"نام مجموعه",required:true}]} /><EntityForm title="سالن جدید" submit={formSubmit("/api/v1/platform", (v) => ({type:"salon",name:v.name,settings:{approvalRequired:v.approvalRequired==="true",cancellationHours:Number(v.cancellationHours||4)}}))} busy={busy} fields={[{name:"name",label:"نام سالن",required:true},{name:"approvalRequired",label:"تأیید مدیر برای رزرو",kind:"select",options:[["true","فعال"],["false","غیرفعال"]]},{name:"cancellationHours",label:"مهلت لغو (ساعت)",kind:"number",defaultValue:"4"}]} /><DataCard title="مجموعه‌ها" rows={data?.organizations||[]} columns={[["name","مجموعه"],["id","شناسه"],["ownerUserId","مالک"]]}/><DataCard title="سالن‌ها و تنظیمات" rows={data?.salons||[]} columns={[["name","سالن"],["id","شناسه"],["settings","تنظیمات"]]} format={(key,value)=>key==="settings"?JSON.stringify(value):String(value??"—")}/></section>}
    {tab === "branches" && <section className="grid gap-4 xl:grid-cols-2"><EntityForm title="ثبت شعبه" submit={formSubmit("/api/v1/platform", (v) => ({type:"branch",salonId:v.salonId,name:v.name,address:v.address,phone:v.phone,chairCount:Number(v.chairCount||1)}))} busy={busy} fields={[{name:"salonId",label:"سالن",kind:"select",options:(data?.salons||[]).map(x=>[x.id,x.name])},{name:"name",label:"نام شعبه",required:true},{name:"address",label:"نشانی"},{name:"phone",label:"تلفن"},{name:"chairCount",label:"تعداد صندلی",kind:"number",defaultValue:"1"}]}/><EntityForm title="قیمت اختصاصی شعبه / آرایشگر" submit={formSubmit("/api/v1/platform", (v) => ({type:"servicePrice",serviceId:v.serviceId,branchId:v.branchId||branchId,barberId:v.barberId||null,price:Number(v.price)}))} busy={busy} fields={[{name:"serviceId",label:"خدمت",kind:"select",options:(data?.services||[]).map(x=>[x.id,x.name])},{name:"branchId",label:"شعبه",kind:"select",options:(data?.branches||[]).map(x=>[x.id,x.name])},{name:"barberId",label:"آرایشگر (اختیاری)",kind:"select",options:[["","قیمت همه آرایشگران"],...(data?.barbers||[]).map(x=>[x.id,x.name])]}, {name:"price",label:"قیمت به تومان",kind:"number",required:true}]}/><DataCard title="شعبه‌ها" rows={data?.branches||[]} columns={[["name","شعبه"],["salonId","سالن"],["address","نشانی"],["phone","تلفن"],["chairCount","صندلی"],["timezone","منطقه زمانی"]]} /></section>}
    {tab === "team" && <section className="grid gap-4 xl:grid-cols-2"><EntityForm title="دعوت / ساخت حساب کاربری" submit={formSubmit("/api/v1/platform", (v) => ({type:"user",name:v.name,phone:v.phone,email:v.email||undefined,username:v.username||undefined,password:v.password,role:v.role,salonId:v.salonId||undefined,branchId:v.branchId||undefined,specialty:v.specialty}))} busy={busy} fields={[{name:"name",label:"نام کامل",required:true},{name:"phone",label:"شماره همراه",required:true},{name:"email",label:"ایمیل (اختیاری)"},{name:"username",label:"نام کاربری (اختیاری)"},{name:"password",label:"گذرواژه (حداقل ۸ نویسه)",kind:"password",required:true},{name:"role",label:"نقش",kind:"select",options:[["ORG_OWNER","مالک مجموعه"],["SALON_MANAGER","مدیر سالن"],["BARBER","آرایشگر"],["RECEPTIONIST","پذیرش"],["ACCOUNTANT","حسابدار"],["CLIENT","مشتری"]]},{name:"salonId",label:"سالن",kind:"select",options:(data?.salons||[]).map(x=>[x.id,x.name])},{name:"branchId",label:"شعبه (اختیاری)",kind:"select",options:[["","همه شعب"],...(data?.branches||[]).map(x=>[x.id,x.name])]}, {name:"specialty",label:"تخصص آرایشگر"}]}/><DataCard title="کاربران و دسترسی‌ها" rows={data?.users||[]} columns={[["name","نام"],["phone","موبایل"],["email","ایمیل"],["username","نام کاربری"],["role","نقش"],["salonId","سالن"],["branchId","شعبه"]]}/><DataCard title="آرایشگران" rows={data?.barbers||[]} columns={[["name","نام"],["specialty","تخصص"],["rating","امتیاز"],["active","فعال"]]} /></section>}
    {tab === "services" && <section className="grid gap-4 xl:grid-cols-2"><EntityForm title="تعریف خدمت" submit={formSubmit("/api/v1/platform", (v) => ({type:"service",name:v.name,category:v.category,durationMin:Number(v.durationMin),basePrice:Number(v.basePrice),description:v.description,branchId:v.branchId||undefined,price:Number(v.price||v.basePrice)}))} busy={busy} fields={[{name:"name",label:"نام خدمت",required:true},{name:"category",label:"دسته‌بندی"},{name:"durationMin",label:"مدت (دقیقه)",kind:"number",required:true},{name:"basePrice",label:"قیمت پایه (تومان)",kind:"number",required:true},{name:"branchId",label:"شعبه قیمت اختصاصی",kind:"select",options:[["","بدون قیمت اختصاصی"],...(data?.branches||[]).map(x=>[x.id,x.name])]}, {name:"price",label:"قیمت این شعبه (در صورت انتخاب)"},{name:"description",label:"توضیحات"}]}/><DataCard title="خدمات و قیمت‌های ثبت‌شده" rows={data?.services||[]} columns={[["name","خدمت"],["category","دسته"],["durationMin","دقیقه"],["basePrice","قیمت پایه"],["customPrice","قیمت اختصاصی"],["branchId","شعبه"]]} format={(key,value)=>key.toLowerCase().includes("price")?toman(value):String(value??"—")}/></section>}
    {tab === "contracts" && <section className="grid gap-4 xl:grid-cols-2"><EntityForm title="قرارداد جدید یا تمدید" submit={formSubmit("/api/v1/contracts", (v) => ({barberId:v.barberId,branchId:v.branchId||branchId,model:v.model,validFrom:v.validFrom||todayIso(),validUntil:v.validUntil||null,terms:{barberPercent:Number(v.barberPercent||50),sourcePercent:{WALK_IN:Number(v.walkInPercent||50),PERSONAL:Number(v.personalPercent||70),REFERRAL:Number(v.referralPercent||60),ONLINE:Number(v.onlinePercent||50)},servicePercent:parseObject(v.servicePercentJson),tiers:parseArray(v.tiersJson),rentMonthly:Number(v.rentMonthly||0),rentDueDay:Number(v.rentDueDay||5)}}))} busy={busy} fields={[{name:"barberId",label:"آرایشگر",kind:"select",options:(data?.barbers||[]).map(x=>[x.id,x.name]),required:true},{name:"branchId",label:"شعبه",kind:"select",options:(data?.branches||[]).map(x=>[x.id,x.name])},{name:"model",label:"مدل قرارداد",kind:"select",options:[["PERCENTAGE","پورسانتی"],["FIXED_RENT","اجاره ثابت صندلی"],["HYBRID","اجاره + پورسانت"],["CUSTOM","سفارشی"]]},{name:"barberPercent",label:"سهم آرایشگر ٪",kind:"number",defaultValue:"50"},{name:"walkInPercent",label:"پورسانت مشتری گذری ٪",kind:"number",defaultValue:"50"},{name:"personalPercent",label:"پورسانت مشتری شخصی ٪",kind:"number",defaultValue:"70"},{name:"referralPercent",label:"پورسانت مشتری معرفی‌شده ٪",kind:"number",defaultValue:"60"},{name:"rentMonthly",label:"اجاره ماهانه (تومان)",kind:"number",defaultValue:"0"},{name:"rentDueDay",label:"روز سررسید اجاره",kind:"number",defaultValue:"5"},{name:"validFrom",label:"شروع قرارداد",kind:"date",defaultValue:todayIso()},{name:"validUntil",label:"پایان (اختیاری)",kind:"date"},{name:"servicePercentJson",label:"درصد اختصاصی خدمات (JSON اختیاری)",placeholder:'{"service_cut":40}'},{name:"tiersJson",label:"پورسانت پلکانی (JSON اختیاری)",placeholder:'[{"threshold":10000000,"percent":60}]'}]}/><DataCard title="تاریخچه قرارداد و تمدید" rows={data?.contracts||[]} columns={[["barberName","آرایشگر"],["branchName","شعبه"],["model","مدل"],["status","وضعیت"],["validFrom","شروع"],["validUntil","پایان"]]} /></section>}
    {tab === "schedule" && <section className="grid gap-4 xl:grid-cols-2"><EntityForm title="برنامه هفتگی آرایشگر" submit={formSubmit("/api/v1/schedule", (v) => ({type:"schedule",barberId:v.barberId,branchId:v.branchId||branchId,weekday:Number(v.weekday),startMin:timeMinutes(v.start),endMin:timeMinutes(v.end),active:true}))} busy={busy} fields={[{name:"barberId",label:"آرایشگر",kind:"select",options:(data?.barbers||[]).map(x=>[x.id,x.name])},{name:"branchId",label:"شعبه",kind:"select",options:(data?.branches||[]).map(x=>[x.id,x.name])},{name:"weekday",label:"روز هفته",kind:"select",options:weekdays.map(x=>[String(x.value),x.label])},{name:"start",label:"شروع",kind:"time",defaultValue:"09:00"},{name:"end",label:"پایان",kind:"time",defaultValue:"21:00"}]}/><EntityForm title="تعطیلی اختصاصی سالن / شعبه" submit={formSubmit("/api/v1/schedule", (v) => ({type:"holiday",date:v.date,title:v.title,branchId:v.branchId||null,shared:false}))} busy={busy} fields={[{name:"date",label:"تاریخ شمسی",kind:"date",required:true},{name:"title",label:"عنوان تعطیلی",required:true},{name:"branchId",label:"شعبه (خالی = کل مجموعه)",kind:"select",options:[["","تمام شعب"],...(data?.branches||[]).map(x=>[x.id,x.name])]}]}/><EntityForm title="مرخصی آرایشگر" submit={formSubmit("/api/v1/schedule", (v) => ({type:"leave",barberId:v.barberId,branchId:v.branchId||branchId,date:v.date,startMin:v.allDay==="on"?0:timeMinutes(v.start),endMin:v.allDay==="on"?1440:timeMinutes(v.end),reason:v.reason}))} busy={busy} fields={[{name:"barberId",label:"آرایشگر",kind:"select",options:(data?.barbers||[]).map(x=>[x.id,x.name])},{name:"branchId",label:"شعبه",kind:"select",options:(data?.branches||[]).map(x=>[x.id,x.name])},{name:"date",label:"تاریخ شمسی",kind:"date",required:true},{name:"start",label:"از ساعت",kind:"time",defaultValue:"00:00"},{name:"end",label:"تا ساعت",kind:"time",defaultValue:"23:59"},{name:"reason",label:"علت"}]}/><DataCard title="برنامه‌های کاری" rows={data?.schedules||[]} columns={[["barberName","آرایشگر"],["branchId","شعبه"],["weekday","روز"],["startMin","شروع"],["endMin","پایان"]]} format={(k,v)=>k==="weekday"?weekdays.find(x=>x.value===v)?.label||String(v):k.endsWith("Min")?minuteTime(v):String(v??"—")}/><DataCard title="تعطیلات رسمی و اختصاصی" rows={data?.holidays||[]} columns={[["date","تاریخ"],["title","عنوان"],["kind","نوع"],["branchId","شعبه"]]} format={(k,v)=>k==="date"?dateFa(String(v)):String(v??"سراسری")}/><DataCard title="مرخصی‌های ثبت‌شده" rows={data?.leaves||[]} columns={[["barberName","آرایشگر"],["date","تاریخ"],["reason","علت"],["status","وضعیت"]]} format={(k,v)=>k==="date"?dateFa(String(v)):String(v??"—")}/></section>}
    {tab === "finance" && <section className="space-y-4"><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Metric title="درآمد ثبت‌شده" value={toman(finance?.totals?.revenue)} icon={<CircleDollarSign/>}/><Metric title="پورسانت آرایشگرها" value={toman(finance?.totals?.barberCommission)} icon={<Wallet/>}/><Metric title="اجاره سررسیدشده" value={toman(finance?.totals?.rentDue)} icon={<Clock3/>}/><Metric title="مانده کیف پول‌ها" value={toman((finance?.wallets||[]).reduce((n,x)=>n+Number(x.balance),0))} icon={<Wallet/>}/></div><EntityForm title="ثبت هزینه سالن" submit={formSubmit("/api/v1/finance", (v) => ({type:"expense",branchId:v.branchId||branchId,category:v.category,description:v.description,amount:Number(v.amount),date:v.date}))} busy={busy} fields={[{name:"branchId",label:"شعبه",kind:"select",options:(data?.branches||[]).map(x=>[x.id,x.name])},{name:"category",label:"دسته"},{name:"description",label:"شرح"},{name:"amount",label:"مبلغ تومان",kind:"number",required:true},{name:"date",label:"تاریخ",kind:"date"}]}/><div className="grid gap-4 xl:grid-cols-2"><EntityForm title="تسویه روزانه / هفتگی / ماهانه" submit={formSubmit("/api/v1/finance", (v) => ({type:"settlement",branchId:v.branchId||branchId,barberId:v.barberId||null,periodType:v.periodType,periodStart:v.periodStart,periodEnd:v.periodEnd||v.periodStart,amount:Number(v.amount),description:v.description}))} busy={busy} fields={[{name:"branchId",label:"شعبه",kind:"select",options:(data?.branches||[]).map(x=>[x.id,x.name])},{name:"barberId",label:"آرایشگر (خالی = سالن)",kind:"select",options:[["","حساب سالن"],...(data?.barbers||[]).map(x=>[x.id,x.name])]}, {name:"periodType",label:"دوره",kind:"select",options:[["DAILY","روزانه"],["WEEKLY","هفتگی"],["MONTHLY","ماهانه"],["CUSTOM","دلخواه"]]},{name:"periodStart",label:"از",kind:"date",required:true},{name:"periodEnd",label:"تا",kind:"date"},{name:"amount",label:"مبلغ تومان",kind:"number",required:true},{name:"description",label:"توضیح"}]}/><div className="space-y-3"><Card><CardHeader><CardTitle className="text-sm">ثبت اجاره ماه جاری</CardTitle></CardHeader><CardContent><p className="mb-3 text-xs text-muted-foreground">ساخت سررسید اجاره برای قراردادهای اجاره ثابت و ترکیبی؛ مورد تکراری ساخته نمی‌شود.</p><Button disabled={busy} onClick={()=>void post("/api/v1/schedule",{type:"rentAccrual"})}><Plus className="h-4 w-4"/> ایجاد سررسید اجاره</Button></CardContent></Card><DataCard title="کیف پول و مانده آرایشگران" rows={finance?.wallets||[]} columns={[["barberName","آرایشگر"],["balance","مانده"]]} format={(k,v)=>toman(v)}/></div></div><DataCard title="اجاره‌های پرداخت‌نشده و یادآوری سررسید" rows={finance?.rentDue||[]} columns={[["barberName","آرایشگر"],["branchName","شعبه"],["amount","مبلغ"],["dueDate","سررسید"],["status","وضعیت"]]} format={(k,v)=>k==="amount"?toman(v):k==="dueDate"?dateFa(String(v)):String(v??"—")}/><DataCard title="گردش مالی و هزینه‌ها" rows={[...(finance?.ledger||[]),...(finance?.expenses||[])]} columns={[["kind","نوع"],["description","شرح"],["amount","مبلغ"],["status","وضعیت"],["created_at","ثبت"]]} format={(k,v)=>k==="amount"?toman(v):String(v??"—")}/></section>}
  </div>;
}

function parseObject(value: string) { try { const parsed=JSON.parse(value||"{}"); return parsed&&typeof parsed==="object"&&!Array.isArray(parsed)?parsed:{}; } catch { return {}; } }
function parseArray(value: string) { try { const parsed=JSON.parse(value||"[]"); return Array.isArray(parsed)?parsed:[]; } catch { return []; } }
function timeMinutes(value: string) { const [h,m]=String(value||"00:00").split(":").map(Number); return h*60+m; }
function minuteTime(value: unknown) { const minutes=Number(value||0); return `${digits(Math.floor(minutes/60)).padStart(2,"۰")}:${digits(minutes%60).padStart(2,"۰")}`; }

function Metric({title,value,icon}:{title:string;value:string;icon:any}) { return <Card><CardContent className="flex items-center gap-3 p-4"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">{icon}</span><div><p className="text-[10px] text-muted-foreground">{title}</p><p className="mt-0.5 text-sm font-black">{value}</p></div></CardContent></Card>; }
function Overview({data,finance,report,onTab}:{data:Platform|null;finance:Finance|null;report:any;onTab:(tab:Tab)=>void}) { return <><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Metric title="مجموعه‌ها / سالن‌ها" value={`${digits(data?.organizations.length)} / ${digits(data?.salons.length)}`} icon={<Building2 className="h-4 w-4"/>}/><Metric title="شعب فعال" value={digits(data?.branches.filter(b=>b.isOpen).length)} icon={<Building2 className="h-4 w-4"/>}/><Metric title="نوبت‌های ثبت‌شده" value={digits(data?.bookings.length)} icon={<CalendarDays className="h-4 w-4"/>}/><Metric title="درآمد ثبت‌شده" value={toman(finance?.totals?.revenue)} icon={<CircleDollarSign className="h-4 w-4"/>}/></div><div className="grid gap-4 xl:grid-cols-2"><Card><CardHeader><CardTitle className="text-sm">جریان کاری</CardTitle></CardHeader><CardContent><div className="grid gap-2 sm:grid-cols-2">{[["branches","مدیریت شعب و نرخ مستقل"],["team","دعوت و تعیین نقش کارکنان"],["contracts","قرارداد و پورسانت"],["schedule","تقویم و ساعات کاری"],["bookings","رزرو و تأیید نوبت"],["finance","اجاره و تسویه مالی"]].map(([id,title])=><button key={id} onClick={()=>onTab(id as Tab)} className="rounded-xl border border-border/60 bg-background p-3 text-right text-xs hover:border-primary/40 hover:bg-muted/40">{title}</button>)}</div></CardContent></Card><DataCard title="آخرین نوبت‌ها" rows={(data?.bookings||[]).slice(0,6)} columns={[["date","تاریخ"],["customerName","مشتری"],["serviceName","خدمت"],["status","وضعیت"]]} format={(k,v)=>k==="date"?dateFa(String(v)):String(v??"—")}/></div><div className="grid gap-4 xl:grid-cols-2"><DataCard title="نزدیک‌ترین اجاره‌های سررسیدشده" rows={(finance?.rentDue||[]).slice(0,6)} columns={[["barberName","آرایشگر"],["amount","مبلغ"],["dueDate","سررسید"]]} format={(k,v)=>k==="amount"?toman(v):k==="dueDate"?dateFa(String(v)):String(v??"—")}/><DataCard title="رخدادهای اخیر" rows={(report?.audit||[]).slice(0,6)} columns={[["action","عملیات"],["entity","بخش"],["actor","کاربر"],["createdAt","زمان"]]} format={(k,v)=>k==="createdAt"?new Intl.DateTimeFormat("fa-IR",{dateStyle:"short"}).format(new Date(String(v))):String(v??"—")}/></div></>; }

type Field={name:string;label:string;kind?:string;required?:boolean;defaultValue?:string;placeholder?:string;options?:Array<string[]>;minDate?:string};
function EntityForm({title,submit,busy,fields,columns=2}:{title:string;submit:(event:FormEvent<HTMLFormElement>)=>void;busy:boolean;fields:Field[];columns?:2|4}) {
  const dateTimeFields = fields.filter((field) => ["date", "time", "datetime"].includes(field.kind || ""));
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(dateTimeFields.map((field) => [field.name, field.defaultValue || ""])));
  const [invalidName, setInvalidName] = useState("");
  const [formError, setFormError] = useState("");
  const initialValues = Object.fromEntries(dateTimeFields.map((field) => [field.name, field.defaultValue || ""]));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const missing = dateTimeFields.find((field) => field.required && !values[field.name]);
    if (missing) {
      event.preventDefault();
      setInvalidName(missing.name);
      setFormError(`لطفاً ${missing.label} را انتخاب کنید.`);
      return;
    }
    setInvalidName("");
    setFormError("");
    submit(event);
  }

  return <Card><CardHeader><CardTitle className="text-sm">{title}</CardTitle></CardHeader><CardContent>
    <form onSubmit={handleSubmit} onReset={() => { setValues(initialValues); setInvalidName(""); setFormError(""); }} className={`grid gap-3 ${columns===4?"sm:grid-cols-2 xl:grid-cols-4":"sm:grid-cols-2"}`}>
      {fields.map((field) => {
        const labelId = `field-${field.name}-label`;
        const wrapper = `space-y-1 text-[10px] text-muted-foreground ${["description","servicePercentJson","tiersJson"].includes(field.name)?"sm:col-span-2":""}`;
        const label = <span id={labelId}>{field.label}{field.required ? <span className="mr-1 text-destructive" aria-hidden="true">*</span> : null}</span>;
        const control = field.kind === "select" ? <select id={field.name} name={field.name} defaultValue={field.defaultValue??field.options?.[0]?.[0]??""} required={field.required} className="h-10 w-full rounded-xl border border-border bg-card px-3 text-xs text-foreground">{field.options?.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select>
          : field.kind === "date" || field.kind === "datetime" ? <JalaliDateTimePicker mode={field.kind as "date" | "datetime"} date={values[field.name] || ""} onDateChange={(value) => { setValues((current) => ({ ...current, [field.name]: value })); if (value) { setInvalidName(""); setFormError(""); } }} dateName={field.name} minDate={field.minDate ?? ""} required={field.required} allowClear={!field.required} invalid={invalidName === field.name} error={invalidName === field.name ? formError : undefined} labelId={labelId} />
          : field.kind === "time" ? <JalaliDateTimePicker mode="time" time={values[field.name] || ""} onTimeChange={(value) => { setValues((current) => ({ ...current, [field.name]: value })); if (value) { setInvalidName(""); setFormError(""); } }} timeName={field.name} required={field.required} invalid={invalidName === field.name} error={invalidName === field.name ? formError : undefined} timeLabel={field.label} />
          : <Input id={field.name} name={field.name} type={field.kind === "number" ? "number" : "text"} defaultValue={field.defaultValue} placeholder={field.placeholder} required={field.required} min={field.kind==="number"?"0":undefined} className="h-10 text-xs"/>;
        return field.kind === "date" || field.kind === "datetime" || field.kind === "time"
          ? <div key={field.name} className={wrapper}>{label}{control}</div>
          : <label key={field.name} htmlFor={field.name} className={wrapper}>{label}{control}</label>;
      })}
      <div className="flex items-end"><Button type="submit" disabled={busy} size="sm"><Plus className="h-3.5 w-3.5"/>{busy?"در حال ثبت…":"ذخیره"}</Button></div>
    </form>
  </CardContent></Card>;
}
function DataCard({title,rows,columns,format,action}:{title:string;rows:any[];columns:[string,string][];format?:(key:string,value:any,row:any)=>string;action?:(row:any)=>React.ReactNode}) { return <Card className="min-w-0"><CardHeader><CardTitle className="flex items-center justify-between gap-2 text-sm"><span>{title}</span><Badge variant="secondary">{fa(rows.length)} مورد</Badge></CardTitle></CardHeader><CardContent><div className="max-h-[420px] overflow-auto rounded-xl border border-border/60"><table className="w-full min-w-[540px] text-right text-[10px]"><thead className="sticky top-0 bg-muted/80 text-muted-foreground"><tr>{columns.map(([key,label])=><th key={key} className="px-3 py-2 font-medium">{label}</th>)}{action&&<th className="px-3 py-2">عملیات</th>}</tr></thead><tbody>{rows.length?rows.map((row,i)=><tr key={row.id||`${i}`} className="border-t border-border/50"><>{columns.map(([key])=><td key={key} className="max-w-48 px-3 py-2 align-top">{format?format(key,row[key],row):formatPlatformValue(key,row[key])}</td>)}{action&&<td className="px-3 py-2">{action(row)}</td>}</></tr>):<tr><td colSpan={columns.length+(action?1:0)} className="px-3 py-8 text-center text-muted-foreground">هنوز داده‌ای ثبت نشده است.</td></tr>}</tbody></table></div></CardContent></Card>; }
function formatPlatformValue(key:string,value:unknown) {
  if (value == null || value === "") return "—";
  if (["date","validFrom","validUntil","dueDate","periodStart","periodEnd","expense_date"].includes(key)) return dateFa(String(value));
  if (["createdAt","created_at"].includes(key)) return dateTimeFa(String(value));
  return String(value);
}
