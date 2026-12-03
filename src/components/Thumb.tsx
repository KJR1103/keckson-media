"use client";

import { useState } from "react";
import { thumbUrl, thumbFallbackUrl } from "@/lib/youtube";

export default function Thumb({ videoId, alt }: { videoId: string; alt: string }) {
  const [src, setSrc] = useState(thumbUrl(videoId));
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => {
        const fallback = thumbFallbackUrl(videoId);
        if (src !== fallback) setSrc(fallback);
      }}
    />
  );
}
