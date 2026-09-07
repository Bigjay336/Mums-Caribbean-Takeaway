import type { Metadata } from "next";
import { getActiveMenu } from "@/db/queries";
import { MenuBrowser } from "@/components/menu-browser";

export const metadata: Metadata = { title: "Menu | Mum's Caribbean & English Cuisine" };
export const dynamic = "force-dynamic";

export default async function MenuPage() {
  const categories = await getActiveMenu();

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <div className="pt-10">
        <p className="text-xs font-bold uppercase tracking-widest text-jerk-red">
          Order for pickup
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-ink sm:text-4xl">
          Our Menu
        </h1>
        <p className="mt-2 max-w-xl text-ink/60">
          Pick your size, add any extras, and choose Harlesden or Harrow Road
          for pickup at checkout.
        </p>
      </div>
      <MenuBrowser categories={categories} />
    </div>
  );
}
