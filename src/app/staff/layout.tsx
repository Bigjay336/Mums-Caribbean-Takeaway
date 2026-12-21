import type { Metadata } from "next";

// Staff area: never indexed, never linked from the public site.
export const metadata: Metadata = {
  title: "Staff | Mum's",
  robots: { index: false, follow: false },
};

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  return children;
}
