import type { Metadata, Viewport } from "next";
import { Anton, DM_Sans } from "next/font/google";
import "./globals.css";
import { OrganizationJsonLd, WebSiteJsonLd } from "@/components/JsonLd";
import SiteAnalytics from "@/components/SiteAnalytics";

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

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://keckson-media.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Keckson Media | Actualités et culture guinéenne",
    template: "%s — Keckson Media",
  },
  description:
    "Le média numérique de la culture guinéenne : actualités, interviews, classements et vidéos de Keckson Media.",
  alternates: {
    canonical: `${SITE_URL}/`,
    types: { "application/rss+xml": `${SITE_URL}/feed.xml` },
  },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: "Keckson Media",
    url: `${SITE_URL}/`,
    images: [{ url: "/hero-keckson.jpg", width: 1280, height: 720, alt: "Keckson Media" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Keckson Media | Actualités et culture guinéenne",
    description: "Actualités, interviews, classements et vidéos de la culture guinéenne.",
    images: ["/hero-keckson.jpg"],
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
    <html lang="fr" data-scroll-behavior="smooth" className={`bg-background ${anton.variable} ${dmSans.variable}`}>
      <body>
        <div className="p">
          {children}
          <OrganizationJsonLd />
          <WebSiteJsonLd />
        </div>
        <SiteAnalytics />
      </body>
    </html>
  );
}
