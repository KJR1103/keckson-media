/**
 * Format d'écriture des articles (simple, sans HTML) :
 *   ## Intertitre          ### Sous-titre
 *   > Citation             - Élément de liste
 *   ![Légende](url-image)  [[video:url-vidéo-ou-youtube|Légende]]
 *   [[galerie:url1 url2 url3|Légende]]  — plusieurs photos côte à côte
 *   **gras**  *italique*  [lien](https://…)
 * Les paragraphes sont séparés par une ligne vide.
 */

export type Inline =
  | { t: "text"; v: string }
  | { t: "b"; c: Inline[] }
  | { t: "i"; c: Inline[] }
  | { t: "a"; href: string; c: Inline[] };

export type Block =
  | { t: "p"; c: Inline[] }
  | { t: "h2"; c: Inline[] }
  | { t: "h3"; c: Inline[] }
  | { t: "quote"; c: Inline[] }
  | { t: "ul"; items: Inline[][] }
  | { t: "img"; src: string; caption: string }
  | { t: "video"; src: string; caption: string }
  | { t: "gallery"; srcs: string[]; caption: string };

export function isSafeUrl(url: string) {
  return /^https:\/\//i.test(url) || /^\/(?!\/)/.test(url);
}

export function youtubeIdFromUrl(url: string): string | null {
  const match =
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/.exec(url);
  return match?.[1] ?? null;
}

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  const pattern = /\*\*(.+?)\*\*|\*(.+?)\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text))) {
    if (match.index > last) out.push({ t: "text", v: text.slice(last, match.index) });
    if (match[1] !== undefined) out.push({ t: "b", c: parseInline(match[1]) });
    else if (match[2] !== undefined) out.push({ t: "i", c: parseInline(match[2]) });
    else if (match[3] !== undefined && match[4] && isSafeUrl(match[4])) {
      out.push({ t: "a", href: match[4], c: parseInline(match[3]) });
    } else out.push({ t: "text", v: match[0] });
    last = match.index + match[0].length;
  }
  if (last < text.length) out.push({ t: "text", v: text.slice(last) });
  return out;
}

export function parseContent(source: string): Block[] {
  const blocks: Block[] = [];
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  let paragraph: string[] = [];
  let list: string[] = [];

  const flush = () => {
    if (paragraph.length) blocks.push({ t: "p", c: parseInline(paragraph.join(" ")) });
    if (list.length) blocks.push({ t: "ul", items: list.map(parseInline) });
    paragraph = [];
    list = [];
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      flush();
      continue;
    }
    const img = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(line);
    const video = /^\[\[video:([^|\]]+)(?:\|([^\]]*))?\]\]$/.exec(line);
    const gallery = /^\[\[galerie:([^|\]]+)(?:\|([^\]]*))?\]\]$/.exec(line);
    const gallerySrcs = gallery ? gallery[1].trim().split(/\s+/).filter(isSafeUrl) : [];
    if (gallerySrcs.length) {
      flush();
      blocks.push({ t: "gallery", srcs: gallerySrcs.slice(0, 12), caption: (gallery?.[2] ?? "").trim() });
    } else if (img && isSafeUrl(img[2])) {
      flush();
      blocks.push({ t: "img", src: img[2], caption: img[1] });
    } else if (video && isSafeUrl(video[1].trim())) {
      flush();
      blocks.push({ t: "video", src: video[1].trim(), caption: (video[2] ?? "").trim() });
    } else if (line.startsWith("### ")) {
      flush();
      blocks.push({ t: "h3", c: parseInline(line.slice(4)) });
    } else if (line.startsWith("## ")) {
      flush();
      blocks.push({ t: "h2", c: parseInline(line.slice(3)) });
    } else if (line.startsWith("> ")) {
      flush();
      blocks.push({ t: "quote", c: parseInline(line.slice(2)) });
    } else if (/^[-•]\s+/.test(line)) {
      if (paragraph.length) {
        blocks.push({ t: "p", c: parseInline(paragraph.join(" ")) });
        paragraph = [];
      }
      list.push(line.replace(/^[-•]\s+/, ""));
    } else {
      if (list.length) {
        blocks.push({ t: "ul", items: list.map(parseInline) });
        list = [];
      }
      paragraph.push(line);
    }
  }
  flush();
  return blocks;
}

/** Première photo du texte de l'article (photo seule ou galerie), ou null. */
export function firstContentImage(source: string): string | null {
  for (const block of parseContent(source)) {
    if (block.t === "img") return block.src;
    if (block.t === "gallery" && block.srcs.length) return block.srcs[0];
  }
  return null;
}

export function plainText(source: string) {
  return source
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[\[(?:video|galerie):[^\]]*\]\]/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*#>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function readingTime(source: string) {
  const words = plainText(source).split(" ").filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

export function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "article";
}

export function isVideoFile(url: string) {
  return /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url);
}
