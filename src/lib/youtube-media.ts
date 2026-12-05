const THUMBNAIL_BASE_URL = "https://i.ytimg.com/vi";

export function cleanDisplayTitle(value: string) {
  return value
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D\u{1F1E6}-\u{1F1FF}]/gu, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .trim();
}

export function watchUrl(id: string) {
  return `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
}

export function shortsUrl(id: string) {
  return `https://www.youtube.com/shorts/${encodeURIComponent(id)}`;
}

export function thumbUrl(id: string) {
  return `${THUMBNAIL_BASE_URL}/${encodeURIComponent(id)}/maxresdefault.jpg`;
}

export function thumbFallbackUrl(id: string) {
  return `${THUMBNAIL_BASE_URL}/${encodeURIComponent(id)}/hqdefault.jpg`;
}
