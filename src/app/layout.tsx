import type { Metadata, Viewport } from "next";
import { Anton, DM_Sans } from "next/font/google";
import "./globals.css";
import { OrganizationJsonLd, WebSiteJsonLd } from "@/components/JsonLd";
import { SiteAnalytics } from "@/components/SiteAnalytics";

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

// Domaine principal officiel : www.kecksonmedia.com.
// La variable NEXT_PUBLIC_SITE_URL de Vercel reste prioritaire si elle est définie.
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.kecksonmedia.com").replace(/\/+$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Keckson Media | Actualités, culture et médias en Guinée",
    template: "%s — Keckson Media",
  },
  description:
    "Keckson Media, média numérique guinéen : actualités, culture, musique, interviews, talents, reportages et vidéos de Guinée.",
  applicationName: "Keckson Media",
  publisher: "Keckson Media",
  creator: "Keckson Media",
  icons: {
    icon: [{ url: "/keckson-icon.svg", type: "image/svg+xml" }],
    shortcut: ["/keckson-icon.svg"],
    apple: [{ url: "/keckson-icon.svg", type: "image/svg+xml" }],
  },
  alternates: {
    canonical: `${SITE_URL}/`,
    types: { "application/rss+xml": `${SITE_URL}/feed.xml` },
  },
  openGraph: {
    type: "website",
    locale: "fr_GN",
    siteName: "Keckson Media",
    title: "Keckson Media | Actualités, culture et médias en Guinée",
    description:
      "Le média numérique guinéen : actualités, culture, musique, interviews, talents, reportages et vidéos.",
    url: `${SITE_URL}/`,
    images: [{ url: "/hero-keckson.jpg", width: 1280, height: 720, alt: "Keckson Media — média guinéen" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Keckson Media | Actualités, culture et médias en Guinée",
    description: "Actualités, culture, interviews et vidéos de Guinée.",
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
          <SiteAnalytics />
        </div>
      </body>
    </html>
  );
}
