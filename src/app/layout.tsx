import type { Metadata, Viewport } from "next";
import { Anton, DM_Sans } from "next/font/google";
import "./globals.css";
import { OrganizationJsonLd, WebSiteJsonLd } from "@/components/JsonLd";

const anton = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-anton",
  display: "swap",
});

const dmSans = DM_Sans({
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  variable: "--font-dm",
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://kecksonmedia.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Keckson Media — La voix de la culture. 1er sur les news.",
    template: "%s — Keckson Media",
  },
  description:
    "Keckson Media : actualités, émission Rencontre, Hit 10, Talents et Podcasts. La voix de la culture guinéenne.",
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: "Keckson Media",
    url: SITE_URL,
  },
  twitter: {
    card: "summary_large_image",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#07111d",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${anton.variable} ${dmSans.variable}`}>
      <body>
        <div className="p">
          {children}
          <OrganizationJsonLd />
          <WebSiteJsonLd />
        </div>
      </body>
    </html>
  );
}
