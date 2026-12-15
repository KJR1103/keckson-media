"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { splitBlocks } from "./photo-content";

/**
 * Éditeur visuel : l'article est une suite de blocs (paragraphes, intertitres, photos, galeries, vidéos).
 * Entre deux blocs, un bouton « ＋ » permet d'insérer une photo, une galerie, un intertitre ou du texte,
 * puis de continuer la rédaction juste en dessous. Le texte enregistré reste au même format que le mode « Texte brut ».
 */

const IMG = /^!\[([^\]]*)\]\(([^)\s]+)\)$/;
const GALLERY = /^\[\[galerie:([^|\]]+)(?:\|([^\]]*))?\]\]$/;
const VIDEO = /^\[\[video:([^|\]]+)(?:\|([^\]]*))?\]\]$/;

type Kind = "text" | "h2" | "h3" | "quote" | "img" | "gallery" | "video";

function kindOf(block: string): Kind {
  if (IMG.test(block)) return "img";
  if (GALLERY.test(block)) return "gallery";
  if (VIDEO.test(block)) return "video";
  if (block.startsWith("### ")) return "h3";
  if (block.startsWith("## ")) return "h2";
  if (block.startsWith("> ")) return "quote";
  return "text";
}

const clean = (s: string) => s.replace(/[[\]|]/g, "");

interface Props {
  content: string;
  onChange: (content: string) => void;
  readOnly?: boolean;
  canUpload: boolean;
  /** Ouvre le choix de photos ; elles seront insérées après le bloc `afterIndex` (-1 = au début). */
  onAddPhotos: (afterIndex: number) => void;
  onRecrop: (src: string, caption: string) => void;
  onAddVideo: (afterIndex: number) => void;
  /** Après une insertion de photo : bloc à la suite duquel reprendre l'écriture. */
  focusAfter: number | null;
  onFocusHandled: () => void;
}

function AutoText({ value, onChange, className, placeholder, readOnly, autoFocusKey, onKeyDown }: {
  value: string;
  onChange: (v: string) => void;
  className: string;
  placeholder: string;
  readOnly?: boolean;
  autoFocusKey?: boolean;
  onKeyDown?: (ev: React.KeyboardEvent<HTMLTextAreaElement>) => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  useEffect(() => {
    if (autoFocusKey && ref.current) {
      ref.current.focus();
      ref.current.setSelectionRange(ref.current.value.length, ref.current.value.length);
    }
  }, [autoFocusKey]);
  return (
    <textarea
      ref={ref}
      className={className}
      value={value}
      rows={1}
      placeholder={placeholder}
      readOnly={readOnly}
      onChange={(ev) => onChange(ev.target.value)}
      onKeyDown={onKeyDown}
    />
  );
}

export default function VisualEditor({ content, onChange, readOnly, canUpload, onAddPhotos, onRecrop, onAddVideo, focusAfter, onFocusHandled }: Props) {
  const [blocks, setBlocks] = useState<string[]>(() => {
    const b = splitBlocks(content);
    return b.length ? b : [""];
  });
  const [focusIndex, setFocusIndex] = useState<number | null>(null);
  const [menuAt, setMenuAt] = useState<number | null>(null);
  const emitted = useRef(content);
  useEffect(() => {
    if (focusIndex === null) return;
    const t = setTimeout(() => setFocusIndex(null), 80);
    return () => clearTimeout(t);
  }, [focusIndex]);

  // Contenu modifié ailleurs (mode texte brut, insertion de photos…) : on relit les blocs.
  useEffect(() => {
    if (content === emitted.current) return;
    emitted.current = content;
    const next = splitBlocks(content);
    if (focusAfter !== null) {
      // Après l'insertion d'une photo : une zone de texte vide juste en dessous pour continuer d'écrire.
      const at = Math.min(focusAfter + 1, next.length);
      next.splice(at, 0, "");
      setFocusIndex(at);
      onFocusHandled();
    }
    setBlocks(next.length ? next : [""]);
  }, [content, focusAfter, onFocusHandled]);

  const commit = (next: string[]) => {
    setBlocks(next);
    const joined = next.map((b) => b.trim()).filter((b) => b && !/^(#{2,3}|>)$/.test(b)).join("\n\n");
    emitted.current = joined;
    onChange(joined);
  };
  const setBlock = (i: number, value: string) => commit(blocks.map((b, k) => (k === i ? value : b)));
  const insertAt = (i: number, value: string) => {
    const next = [...blocks];
    next.splice(i, 0, value);
    commit(next);
    setFocusIndex(i);
    setMenuAt(null);
  };
  const remove = (i: number) => {
    const next = blocks.filter((_, k) => k !== i);
    commit(next.length ? next : [""]);
  };
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= blocks.length) return;
    const next = [...blocks];
    [next[i], next[j]] = [next[j], next[i]];
    commit(next);
  };

  /** Entrée deux fois de suite dans un paragraphe : nouveau paragraphe en dessous. */
  const onTextKey = (i: number) => (ev: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const el = ev.currentTarget;
    if (ev.key === "Enter" && !ev.shiftKey && el.selectionStart === el.value.length && el.value.endsWith("\n")) {
      ev.preventDefault();
      const next = [...blocks];
      next[i] = el.value.replace(/\n+$/, "");
      next.splice(i + 1, 0, "");
      commit(next);
      setFocusIndex(i + 1);
    }
    if (ev.key === "Backspace" && el.value === "" && blocks.length > 1) {
      ev.preventDefault();
      remove(i);
      setFocusIndex(Math.max(0, i - 1));
    }
  };

  const InsertBar = ({ after }: { after: number }) => {
    if (readOnly) return null;
    const open = menuAt === after;
    return (
      <div className={`vbInsert${open ? " open" : ""}`}>
        <button type="button" className="vbPlus" onClick={() => setMenuAt(open ? null : after)} aria-expanded={open} aria-label="Insérer ici">＋</button>
        {open && (
          <div className="vbMenu">
            <button type="button" disabled={!canUpload} onClick={() => { setMenuAt(null); onAddPhotos(after); }}>📷 Photo(s)</button>
            <button type="button" onClick={() => insertAt(after + 1, "")}>¶ Paragraphe</button>
            <button type="button" onClick={() => insertAt(after + 1, "## ")}>H2 Intertitre</button>
            <button type="button" onClick={() => insertAt(after + 1, "> ")}>❝ Citation</button>
            <button type="button" onClick={() => { setMenuAt(null); onAddVideo(after); }}>🎬 Vidéo</button>
          </div>
        )}
      </div>
    );
  };

  const Tools = ({ i }: { i: number }) =>
    readOnly ? null : (
      <div className="vbTools">
        <button type="button" onClick={() => move(i, -1)} disabled={i === 0} title="Monter" aria-label="Monter">↑</button>
        <button type="button" onClick={() => move(i, 1)} disabled={i === blocks.length - 1} title="Descendre" aria-label="Descendre">↓</button>
        <button type="button" onClick={() => remove(i)} title="Supprimer" aria-label="Supprimer">✕</button>
      </div>
    );

  return (
    <div className="vEditor">
      <InsertBar after={-1} />
      {blocks.map((block, i) => {
        const kind = kindOf(block);
        const focus = focusIndex === i;
        let body: React.ReactNode;
        if (kind === "img") {
          const [, caption, src] = IMG.exec(block)!;
          body = (
            <figure className="vbFigure">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={caption} />
              <input className="vbCaption" value={caption} readOnly={readOnly} placeholder="Légende (facultatif)" onChange={(ev) => setBlock(i, `![${clean(ev.target.value)}](${src})`)} />
              {!readOnly && canUpload && <button type="button" className="linkBtn" onClick={() => onRecrop(src, caption)}>✂ Recadrer</button>}
            </figure>
          );
        } else if (kind === "gallery") {
          const [, list, cap = ""] = GALLERY.exec(block)!;
          const srcs = list.trim().split(/\s+/);
          body = (
            <figure className="vbFigure">
              <div className={`vbGallery n${Math.min(srcs.length, 3)}`}>
                {srcs.map((src, k) => (
                  <div key={`${src}-${k}`} className="vbGItem">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="" />
                    {!readOnly && canUpload && <button type="button" className="vbGBtn" onClick={() => onRecrop(src, "")} title="Recadrer">✂</button>}
                  </div>
                ))}
              </div>
              <input className="vbCaption" value={cap.trim()} readOnly={readOnly} placeholder="Légende de la galerie (facultatif)" onChange={(ev) => setBlock(i, `[[galerie:${srcs.join(" ")}${clean(ev.target.value) ? `|${clean(ev.target.value)}` : ""}]]`)} />
            </figure>
          );
        } else if (kind === "video") {
          const [, src, cap = ""] = VIDEO.exec(block)!;
          body = (
            <div className="vbVideo">
              <span>🎬 Vidéo</span>
              <small>{src}</small>
              <input className="vbCaption" value={cap.trim()} readOnly={readOnly} placeholder="Légende (facultatif)" onChange={(ev) => setBlock(i, `[[video:${src}|${clean(ev.target.value)}]]`)} />
            </div>
          );
        } else {
          const prefix = kind === "h2" ? "## " : kind === "h3" ? "### " : kind === "quote" ? "> " : "";
          const text = block.slice(prefix.length);
          body = (
            <AutoText
              className={`vbText ${kind}`}
              value={text}
              readOnly={readOnly}
              autoFocusKey={focus}
              placeholder={kind === "h2" || kind === "h3" ? "Intertitre" : kind === "quote" ? "Citation" : "Écrivez ici… (Entrée deux fois = nouveau paragraphe)"}
              onChange={(v) => setBlock(i, prefix + v)}
              onKeyDown={kind === "text" ? onTextKey(i) : undefined}
            />
          );
        }
        return (
          <div key={i} className={`vbBlock k-${kind}`}>
            {body}
            <Tools i={i} />
            <InsertBar after={i} />
          </div>
        );
      })}
    </div>
  );
}
