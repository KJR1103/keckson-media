import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Keckson Media — La voix de la culture. 1er sur les news.",
    template: "%s — Keckson Media",
  },
  description:
    "Keckson Media : actualités, émission Rencontre, Hit 10, Talents et Podcasts. La voix de la culture guinéenne.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <div className="p">{children}</div>
      </body>
    </html>
  );
}
