import type { Metadata, Viewport } from "next";

// Staff area: never indexed, never linked from the public site.
// The manifest and icons let staff add it to their phone's home screen as an app.
export const metadata: Metadata = {
  title: "Staff | Mum's",
  robots: { index: false, follow: false },
  manifest: "/staff/manifest.webmanifest",
  icons: {
    icon: [{ url: "/staff/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/staff/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: { capable: true, title: "Mum's Stock", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#d0322a",
};

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  return children;
}
