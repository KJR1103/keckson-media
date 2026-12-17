import type { Metadata } from "next";

// Toujours utiliser le domaine canonique public. NEXT_PUBLIC_SITE_URL peut le remplacer
// explicitement par environnement (preview, staging ou production).
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.kecksonmedia.com").replace(/\/+$/, "");
export const SITE_NAME = "Keckson Media";
export const DEFAULT_OG_IMAGE = "/hero-keckson.jpg";

export function absoluteUrl(path: string) {
  return new URL(path, `${SITE_URL}/`).toString();
}

export function pageMetadata({
  title,
  description,
  path,
  image = DEFAULT_OG_IMAGE,
  index = true,
}: {
  title: string;
  description: string;
  path: string;
  image?: string;
  index?: boolean;
}): Metadata {
  const url = absoluteUrl(path);
  const imageUrl = absoluteUrl(image);
  const brandedTitle = `${title} — ${SITE_NAME}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      title: brandedTitle,
      description,
      url,
      siteName: SITE_NAME,
      locale: "fr_GN",
      images: [{ url: imageUrl, width: 1280, height: 720, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title: brandedTitle,
      description,
      images: [imageUrl],
    },
    robots: { index, follow: true },
  };
}

export function videoMetadata({
  title,
  description,
  path,
  image,
  publishedTime,
}: {
  title: string;
  description: string;
  path: string;
  image: string;
  publishedTime?: string;
}): Metadata {
  const url = absoluteUrl(path);
  const imageUrl = absoluteUrl(image);
  const brandedTitle = `${title} — ${SITE_NAME}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "video.other",
      title: brandedTitle,
      description,
      url,
      siteName: SITE_NAME,
      locale: "fr_GN",
      images: [{ url: imageUrl, alt: title }],
      ...(publishedTime ? { publishedTime } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: brandedTitle,
      description,
      images: [imageUrl],
    },
    robots: { index: true, follow: true },
  };
}
