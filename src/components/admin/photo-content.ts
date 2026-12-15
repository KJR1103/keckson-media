/**
 * Outils de l'éditeur pour placer, lister, remplacer, déplacer et retirer les photos du texte d'un article.
 * Le texte est découpé en blocs séparés par une ligne vide (paragraphe, intertitre, photo, galerie…).
 */

const IMG_LINE = /^!\[([^\]]*)\]\(([^)\s]+)\)$/;
const GALLERY_LINE = /^\[\[galerie:([^|\]]+)(?:\|([^\]]*))?\]\]$/;
const VIDEO_LINE = /^\[\[video:/;

export function splitBlocks(content: string) {
  return content
    .replace(/\r\n/g, "\n")
    .split(/\n[ \t]*\n/)
    .map((b) => b.trim())
    .filter(Boolean);
}

const joinBlocks = (blocks: string[]) => blocks.join("\n\n");

function describe(block: string) {
  if (IMG_LINE.test(block)) return "📷 photo";
  if (GALLERY_LINE.test(block)) return "🖼 galerie";
  if (VIDEO_LINE.test(block)) return "🎬 vidéo";
  const text = block.replace(/^#+\s*|^>\s*|^[-•]\s+/gm, "").replace(/[*_[\]]/g, "").replace(/\(https?:[^)]*\)/g, "").replace(/\s+/g, " ").trim();
  return `« ${text.length > 45 ? `${text.slice(0, 45)}…` : text} »`;
}

/** Emplacements proposés : au curseur, au début, après chaque bloc, à la fin. */
export function positionOptions(content: string, withCursor: boolean) {
  const blocks = splitBlocks(content);
  let paragraph = 0;
  const options: { value: string; label: string }[] = [];
  if (withCursor) options.push({ value: "cursor", label: "À l'endroit du curseur dans le texte" });
  options.push({ value: "start", label: "Au tout début du texte" });
  blocks.forEach((block, i) => {
    const isText = !IMG_LINE.test(block) && !GALLERY_LINE.test(block) && !VIDEO_LINE.test(block) && !block.startsWith("#");
    if (isText) paragraph += 1;
    const what = block.startsWith("## ") || block.startsWith("### ") ? "l'intertitre" : isText ? `le paragraphe ${paragraph}` : "";
    options.push({ value: `after:${i}`, label: `Après ${what ? `${what} ` : ""}${describe(block)}` });
  });
  options.push({ value: "end", label: "À la fin du texte" });
  return options;
}

/** Insère un bloc à l'emplacement choisi (« cursor » utilise la position donnée). */
export function insertBlockAt(content: string, position: string, block: string, cursor: number) {
  if (position === "cursor") {
    const pos = Math.min(Math.max(cursor, 0), content.length);
    const before = content.slice(0, pos).replace(/\s*$/, "");
    const after = content.slice(pos).replace(/^\s*/, "");
    return [before, block, after].filter(Boolean).join("\n\n");
  }
  const blocks = splitBlocks(content);
  if (position === "start") return joinBlocks([block, ...blocks]);
  if (position.startsWith("after:")) {
    const i = Math.min(Number(position.slice(6)) || 0, blocks.length - 1);
    return joinBlocks([...blocks.slice(0, i + 1), block, ...blocks.slice(i + 1)]);
  }
  return joinBlocks([...blocks, block]);
}

export interface ArticlePhoto {
  src: string;
  caption: string;
  kind: "img" | "gallery";
  blockIndex: number;
}

/** Toutes les photos du texte, dans l'ordre. */
export function listPhotos(content: string): ArticlePhoto[] {
  const out: ArticlePhoto[] = [];
  splitBlocks(content).forEach((block, blockIndex) => {
    const img = IMG_LINE.exec(block);
    if (img) out.push({ src: img[2], caption: img[1], kind: "img", blockIndex });
    const gallery = GALLERY_LINE.exec(block);
    if (gallery) {
      for (const src of gallery[1].trim().split(/\s+/)) out.push({ src, caption: (gallery[2] ?? "").trim(), kind: "gallery", blockIndex });
    }
  });
  return out;
}

/** Remplace une photo (après recadrage) ; la légende d'une photo seule peut être mise à jour. */
export function replacePhoto(content: string, oldSrc: string, newSrc: string, caption?: string) {
  return joinBlocks(
    splitBlocks(content).map((block) => {
      const img = IMG_LINE.exec(block);
      if (img && img[2] === oldSrc) return `![${(caption ?? img[1]).replace(/[[\]]/g, "")}](${newSrc})`;
      const gallery = GALLERY_LINE.exec(block);
      if (gallery) {
        const srcs = gallery[1].trim().split(/\s+/).map((s) => (s === oldSrc ? newSrc : s));
        return `[[galerie:${srcs.join(" ")}${gallery[2] ? `|${gallery[2].trim()}` : ""}]]`;
      }
      return block;
    })
  );
}

/** Retire une photo ; une galerie qui n'a plus qu'une photo redevient une photo simple. */
export function removePhoto(content: string, src: string) {
  const blocks: string[] = [];
  for (const block of splitBlocks(content)) {
    const img = IMG_LINE.exec(block);
    if (img && img[2] === src) continue;
    const gallery = GALLERY_LINE.exec(block);
    if (gallery) {
      const srcs = gallery[1].trim().split(/\s+/).filter((s) => s !== src);
      const caption = (gallery[2] ?? "").trim();
      if (srcs.length === 0) continue;
      blocks.push(srcs.length === 1 ? `![${caption}](${srcs[0]})` : `[[galerie:${srcs.join(" ")}${caption ? `|${caption}` : ""}]]`);
      continue;
    }
    blocks.push(block);
  }
  return joinBlocks(blocks);
}

/** Déplace le bloc (photo ou galerie entière) qui contient cette photo. */
export function movePhotoBlock(content: string, blockIndex: number, position: string) {
  const blocks = splitBlocks(content);
  const [moved] = blocks.splice(blockIndex, 1);
  if (!moved) return content;
  if (position.startsWith("after:")) {
    // Les indices ont été calculés avant le retrait du bloc.
    const target = Number(position.slice(6));
    const adjusted = target > blockIndex ? target - 1 : target;
    return insertBlockAt(joinBlocks(blocks), `after:${adjusted}`, moved, 0);
  }
  return insertBlockAt(joinBlocks(blocks), position, moved, 0);
}

/** Bloc à insérer pour une ou plusieurs photos. */
export function photoBlocks(urls: string[], captions: string[], asGallery: boolean) {
  const clean = (s: string) => s.replace(/[[\]|]/g, "").trim();
  if (asGallery && urls.length > 1) return `[[galerie:${urls.join(" ")}${clean(captions[0] ?? "") ? `|${clean(captions[0])}` : ""}]]`;
  return urls.map((url, i) => `![${clean(captions[i] ?? "")}](${url})`).join("\n\n");
}
