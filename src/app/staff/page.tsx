import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { StaffApp } from "@/components/staff/staff-app";

export const dynamic = "force-dynamic";

export default async function StaffPage() {
  const user = await getSessionUser();
  // Staff logins and the owner's admin login both get in; everyone else (including customers) is sent to the staff sign-in.
  if (!user || (user.type !== "staff" && user.type !== "admin")) redirect("/staff/login");
  return <StaffApp />;
}
