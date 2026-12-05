"use client";

import { useState } from "react";
import Image from "next/image";
import { thumbUrl, thumbFallbackUrl } from "@/lib/youtube-media";

type ThumbProps = {
  videoId: string;
  alt: string;
  loading?: "eager" | "lazy";
  fetchPriority?: "high" | "low" | "auto";
  sizes?: string;
};

export default function Thumb({
  videoId,
  alt,
  loading = "lazy",
  fetchPriority = "auto",
  sizes = "(max-width: 640px) 100vw, (max-width: 1100px) 50vw, 33vw",
}: ThumbProps) {
  const [src, setSrc] = useState(thumbUrl(videoId));

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      loading={loading}
      fetchPriority={fetchPriority}
      decoding="async"
      onError={() => {
        const fallback = thumbFallbackUrl(videoId);
        if (src !== fallback) setSrc(fallback);
      }}
    />
  );
}
