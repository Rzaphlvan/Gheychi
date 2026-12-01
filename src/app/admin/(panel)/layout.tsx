"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AdminSidebar } from "@/components/admin/AdminSidebar";

const ADMIN_ROLES = ["SUPER_ADMIN", "ORG_OWNER", "SALON_MANAGER", "BARBER", "RECEPTIONIST", "ACCOUNTANT", "SUPER", "OWNER", "MANAGER"];

export default function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function verify() {
      const token = localStorage.getItem("gheychi_session");
      if (!token) { router.replace("/admin/login"); return; }
      try {
        const response = await fetch("/api/v1/auth", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw new Error("نشست معتبر نیست.");
        if (!ADMIN_ROLES.includes(String(result.user?.role || ""))) {
          if (!cancelled) router.replace("/");
          return;
        }
        localStorage.setItem("gheychi_user", JSON.stringify(result.user));
        if (!cancelled) setAuthorized(true);
      } catch {
        localStorage.removeItem("gheychi_session");
        localStorage.removeItem("gheychi_user");
        router.replace("/admin/login?reason=staff-only");
      }
    }
    setAuthorized(false);
    void verify();
    return () => { cancelled = true; };
  }, [pathname, router]);

  if (!authorized) return <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground" dir="rtl">در حال بررسی دسترسی…</div>;
  return (
    <div className="min-h-screen bg-background">
      <AdminSidebar />
      <div className="md:pr-72">
        <main className="admin-content mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}
