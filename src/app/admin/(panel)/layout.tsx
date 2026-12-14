"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { HOME_PATH, canOpenPath, normalizeRole, type StaffRole } from "@/lib/roles";
import { apiGet } from "@/lib/api-client";

type Me = { user: { role: string; capabilities: string[] }; branchId: string | null };

export default function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function verify() {
      if (!localStorage.getItem("tiyma_session") && !document.cookie.includes("tiyma_session=")) {
        router.replace("/login?tab=staff");
        return;
      }
      try {
        const me = await apiGet<Me>("/api/v1/me");
        const role = String(me.user?.role || "");
        if (!normalizeRole(role) || role === "CLIENT") {
          if (!cancelled) router.replace("/");
          return;
        }
        if (!canOpenPath(role, pathname, me.user.capabilities)) {
          const home = HOME_PATH[normalizeRole(role) as StaffRole] || "/admin";
          if (!cancelled) router.replace(home === pathname ? "/admin" : home);
          return;
        }
        localStorage.setItem("tiyma_user", JSON.stringify({ role, name: "", capabilities: me.user.capabilities }));
        if (me.branchId && !localStorage.getItem("tiyma_branch")) localStorage.setItem("tiyma_branch", me.branchId);
        if (!cancelled) setAuthorized(true);
      } catch {
        localStorage.removeItem("tiyma_session");
        localStorage.removeItem("tiyma_user");
        router.replace("/login?tab=staff");
      }
    }
    setAuthorized(false);
    void verify();
    return () => { cancelled = true; };
  }, [pathname, router]);

  if (!authorized)
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground" dir="rtl">
        <div className="flex items-center gap-3 rounded-full border border-border/60 bg-card/70 px-5 py-3 shadow-card backdrop-blur">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-l-transparent" aria-hidden="true" />
          در حال بررسی دسترسی…
        </div>
      </div>
    );
  return (
    <div className="min-h-screen bg-background">
      <AdminSidebar />
      <div className="md:pr-72">
        <main className="admin-content mx-auto max-w-7xl px-4 pb-28 pt-5 md:px-8 md:py-9">{children}</main>
      </div>
    </div>
  );
}
