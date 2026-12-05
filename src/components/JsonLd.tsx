import type { YouTubeVideo } from "@/lib/youtube";
import { absoluteUrl, SITE_NAME, SITE_URL } from "@/lib/seo";
import { thumbFallbackUrl } from "@/lib/youtube-media";

function serializeJsonLd(data: Record<string, unknown>) {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}

export function OrganizationJsonLd() {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": ["Organization", "NewsMediaOrganization"],
        name: SITE_NAME,
        url: SITE_URL,
        logo: absoluteUrl("/logo-keckson.jpeg"),
        sameAs: ["https://www.youtube.com/@Keckson_Media"],
        foundingLocation: "Conakry, Guinée",
      }}
    />
  );
}

export function WebSiteJsonLd() {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: SITE_NAME,
        url: absoluteUrl("/"),
        inLanguage: "fr-FR",
        potentialAction: {
          "@type": "SearchAction",
          target: `${SITE_URL}/recherche?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      }}
    />
  );
}

export function BreadcrumbJsonLd({ items }: { items: { name: string; href?: string }[] }) {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: items.map((item, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: item.name,
          ...(item.href ? { item: absoluteUrl(item.href) } : {}),
        })),
      }}
    />
  );
}

export function VideoJsonLd({ video }: { video: YouTubeVideo }) {
  const uploadDate = video.published && Number.isFinite(Date.parse(video.published))
    ? new Date(video.published).toISOString()
    : undefined;

  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "VideoObject",
        name: video.title,
        description: video.description?.trim() || video.title,
        thumbnailUrl: [thumbFallbackUrl(video.id)],
        ...(uploadDate ? { uploadDate } : {}),
        embedUrl: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.id)}`,
        contentUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(video.id)}`,
        publisher: {
          "@type": "Organization",
          name: SITE_NAME,
          logo: { "@type": "ImageObject", url: absoluteUrl("/logo-keckson.jpeg") },
        },
        inLanguage: "fr-FR",
      }}
    />
  );
}
