import type { Metadata } from "next";
import "./admin.css";

export const metadata: Metadata = {
  title: { default: "Espace rédaction", template: "%s — Espace rédaction Keckson Media" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="adm">{children}</div>;
}
