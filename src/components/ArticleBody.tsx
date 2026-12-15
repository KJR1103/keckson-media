import type { ReactNode } from "react";
import { parseContent, type Inline } from "@/lib/content";
import LiteVideo from "./LiteVideo";

function renderInline(nodes: Inline[], keyPrefix = "i"): ReactNode[] {
  return nodes.map((node, index) => {
    const key = `${keyPrefix}-${index}`;
    switch (node.t) {
      case "text":
        return node.v;
      case "b":
        return <strong key={key}>{renderInline(node.c, key)}</strong>;
      case "i":
        return <em key={key}>{renderInline(node.c, key)}</em>;
      case "a": {
        const external = /^https?:/i.test(node.href);
        return (
          <a key={key} href={node.href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
            {renderInline(node.c, key)}
          </a>
        );
      }
    }
  });
}

export default function ArticleBody({ content, title }: { content: string; title: string }) {
  const blocks = parseContent(content);
  return (
    <div className="artBody">
      {blocks.map((block, index) => {
        const key = `b-${index}`;
        switch (block.t) {
          case "p":
            return <p key={key}>{renderInline(block.c, key)}</p>;
          case "h2":
            return <h2 key={key} className="hd">{renderInline(block.c, key)}</h2>;
          case "h3":
            return <h3 key={key}>{renderInline(block.c, key)}</h3>;
          case "quote":
            return <blockquote key={key} className="q">{renderInline(block.c, key)}</blockquote>;
          case "ul":
            return (
              <ul key={key}>
                {block.items.map((item, i) => (
                  <li key={`${key}-${i}`}>{renderInline(item, `${key}-${i}`)}</li>
                ))}
              </ul>
            );
          case "img":
            return (
              <figure key={key}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={block.src} alt={block.caption || title} loading="lazy" />
                {block.caption && <figcaption>{block.caption}</figcaption>}
              </figure>
            );
          case "gallery":
            return (
              <figure key={key} className={`gallery n${Math.min(block.srcs.length, 4)}`}>
                <div className="galleryGrid">
                  {block.srcs.map((src, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={`${key}-${i}`} src={src} alt={block.caption ? `${block.caption} (${i + 1})` : `${title} — photo ${i + 1}`} loading="lazy" />
                  ))}
                </div>
                {block.caption && <figcaption>{block.caption}</figcaption>}
              </figure>
            );
          case "video":
            return (
              <figure key={key}>
                <LiteVideo src={block.src} title={block.caption || title} />
                {block.caption && <figcaption>{block.caption}</figcaption>}
              </figure>
            );
        }
      })}
    </div>
  );
}
