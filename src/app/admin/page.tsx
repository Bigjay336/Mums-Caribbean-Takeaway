import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AdminIndexPage() {
  const user = await getSessionUser();
  redirect(user?.type === "admin" ? "/admin/orders" : "/admin/login");
}
