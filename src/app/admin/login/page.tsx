import { redirect } from "next/navigation";

export const metadata = { title: "ورود" };

/** Old address kept so saved links still work. The login page is now /login. */
export default function LegacyAdminLoginPage() {
  redirect("/login?tab=staff");
}
