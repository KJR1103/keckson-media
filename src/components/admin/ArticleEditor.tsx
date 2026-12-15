"use client";

import { useCallback, useRef, useState } from "react";
import VisualEditor from "./VisualEditor";
import { createPortal } from "react-dom";
import { saveArticle } from "@/app/admin/actions";
import { CATEGORIES } from "@/lib/categories";
import { youtubeIdFromUrl } from "@/lib/content";
import ArticleBody from "@/components/ArticleBody";
import LiteVideo from "@/components/LiteVideo";
import { Field, FormMessage, SubmitButton, useServerForm } from "@/components/forms/FormBits";
import { uploadMedia } from "./upload";
import PhotoDialog, { type AspectKey, type PhotoInput, type PhotoResult } from "./PhotoDialog";
import { insertBlockAt, listPhotos, movePhotoBlock, photoBlocks, positionOptions, removePhoto, replacePhoto, splitBlocks } from "./photo-content";

type PhotoJob =
  | { mode: "body"; items: PhotoInput[]; positions: { value: string; label: string }[]; defaultPosition: string; cursor: number }
  | { mode: "cover"; items: PhotoInput[] }
  | { mode: "replace"; items: PhotoInput[]; oldSrc: string; isCover: boolean; aspect: AspectKey };

/** Adresse lisible par le canvas de recadrage : les photos déjà en ligne passent par la route proxy du site. */
const editableSrc = (src: string) => (src.startsWith("blob:") ? src : `/api/admin/image?src=${encodeURIComponent(src)}`);

export interface EditorArticle {
  id: number;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  cover_url: string | null;
  video_url: string | null;
  featured: boolean;
  status: string;
}

interface Props {
  article?: EditorArticle;
  role: "admin" | "redacteur";
  channelVideos: { id: string; title: string }[];
  blobEnabled: boolean;
  storageAvailable: boolean;
  storageHelp?: string | null;
  readOnly?: boolean;
  /** Réglages réservés aux administrateurs (auteur, date, adresse). */
  advanced?: AdvancedSettings;
}

export interface AdvancedSettings {
  authors: { id: number; name: string }[];
  slug: string;
  authorId: number | null;
  publishedAt: string; // « AAAA-MM-JJTHH:MM » (heure de Conakry, UTC+0)
}

const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,image/gif,image/avif";
const VIDEO_ACCEPT = "video/mp4,video/webm,video/quicktime";

const TEMPLATE = `Rédigez ici l'introduction de votre article.

## Intertitre

Développez votre sujet. Utilisez **le gras** pour les mots importants.

> Une citation forte de la personne interviewée.
`;

export default function ArticleEditor({ article, role, channelVideos, blobEnabled, storageAvailable, storageHelp, readOnly, advanced }: Props) {
  const { state, onSubmit, pending } = useServerForm(saveArticle);
  const e = state.errors ?? {};
  const [title, setTitle] = useState(article?.title ?? "");
  const [excerpt, setExcerpt] = useState(article?.excerpt ?? "");
  const [category, setCategory] = useState(article?.category ?? "");
  const [content, setContent] = useState(article?.content ?? (article ? "" : TEMPLATE));
  const [cover, setCover] = useState(article?.cover_url ?? "");
  const [video, setVideo] = useState(article?.video_url ?? "");
  const [tab, setTab] = useState<"visual" | "write" | "preview">("visual");
  const [focusAfter, setFocusAfter] = useState<number | null>(null);
  const [progress, setProgress] = useState<{ label: string; pct: number } | null>(null);
  const [uploadError, setUploadError] = useState("");
  const textRef = useRef<HTMLTextAreaElement>(null);
  const cursorRef = useRef<number | null>(null);
  const [photoJob, setPhotoJob] = useState<PhotoJob | null>(null);
  const rememberCursor = () => {
    if (textRef.current) cursorRef.current = textRef.current.selectionEnd;
  };

  const insert = (before: string, after = "", placeholder = "") => {
    const el = textRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = content.slice(start, end) || placeholder;
    const next = content.slice(0, start) + before + selected + after + content.slice(end);
    setContent(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  };

  const insertBlock = (block: string) => {
    const el = textRef.current;
    const pos = el?.selectionEnd ?? content.length;
    const prefix = content.slice(0, pos).replace(/\n*$/, "");
    const next = `${prefix}${prefix ? "\n\n" : ""}${block}\n\n${content.slice(pos).replace(/^\n*/, "")}`;
    setContent(next);
  };

  const uploadErrorRef = useRef("");
  const doUpload = async (file: File, label: string) => {
    setUploadError("");
    setProgress({ label, pct: 0 });
    try {
      const url = await uploadMedia(file, blobEnabled, (pct) => setProgress({ label, pct }));
      return url;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Échec de l'envoi du fichier.";
      uploadErrorRef.current = message;
      setUploadError(message);
      return null;
    } finally {
      setProgress(null);
    }
  };

  const pick = (accept: string, cb: (file: File) => void, multiple = false) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.multiple = multiple;
    input.onchange = async () => {
      // Plusieurs fichiers : envoyés l'un après l'autre, dans l'ordre choisi.
      for (const file of Array.from(input.files ?? [])) await cb(file);
    };
    input.click();
  };

  const pickFiles = (accept: string, multiple: boolean, cb: (files: File[]) => void) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.multiple = multiple;
    input.onchange = () => cb(Array.from(input.files ?? []));
    input.click();
  };

  const toItems = (files: File[]): PhotoInput[] => files.slice(0, 12).map((f) => ({ src: URL.createObjectURL(f), name: f.name, caption: "" }));

  /** Ouvre la fenêtre de recadrage pour des photos à placer dans le texte. */
  const openBodyPhotos = (files: File[], afterIndex?: number) => {
    const images = files.filter((f) => f.type.startsWith("image/"));
    if (!images.length) return;
    if (!storageAvailable) {
      setUploadError(storageHelp || "Téléversement indisponible.");
      return;
    }
    const cursor = cursorRef.current;
    const withCursor = afterIndex === undefined && tab === "write" && cursor !== null && cursor > 0 && cursor < content.length;
    setPhotoJob({
      mode: "body",
      items: toItems(images),
      positions: positionOptions(content, withCursor),
      defaultPosition: afterIndex !== undefined ? (afterIndex < 0 ? "start" : `after:${afterIndex}`) : withCursor ? "cursor" : "end",
      cursor: cursor ?? content.length,
    });
  };

  const clearFocusAfter = useCallback(() => setFocusAfter(null), []);

  /** Vidéo insérée à un endroit précis : lien YouTube, ou fichier envoyé. */
  const addVideoAt = (after: number) => {
    const position = after < 0 ? "start" : `after:${after}`;
    const link = window.prompt("Collez un lien YouTube.\nPour envoyer un fichier vidéo depuis l'appareil, laissez vide et validez.");
    if (link === null) return;
    const yt = youtubeIdFromUrl(link.trim());
    if (link.trim() && !yt) {
      setUploadError("Lien YouTube non reconnu.");
      return;
    }
    if (yt) {
      setContent((c) => insertBlockAt(c, position, `[[video:https://www.youtube.com/watch?v=${yt}|]]`, 0));
      return;
    }
    if (!storageAvailable) {
      setUploadError(storageHelp || "Téléversement indisponible.");
      return;
    }
    pick(VIDEO_ACCEPT, async (file) => {
      const url = await doUpload(file, "Vidéo");
      if (url) setContent((c) => insertBlockAt(c, position, `[[video:${url}|]]`, 0));
    });
  };

  const closePhotoJob = () => {
    photoJob?.items.forEach((it) => it.src.startsWith("blob:") && URL.revokeObjectURL(it.src));
    setPhotoJob(null);
  };

  const finishPhotoJob = async (result: PhotoResult) => {
    if (!photoJob) return;
    const urls: string[] = [];
    for (const [i, file] of result.files.entries()) {
      const url = await doUpload(file, `Photo${result.files.length > 1 ? ` ${i + 1}/${result.files.length}` : ""}`);
      if (!url) throw new Error("Envoi interrompu : " + (uploadErrorRef.current || "réessayez."));
      urls.push(url);
    }
    if (photoJob.mode === "cover") setCover(urls[0]);
    if (photoJob.mode === "body") {
      const block = photoBlocks(urls, result.captions, result.asGallery);
      const next = insertBlockAt(content, result.position, block, photoJob.cursor);
      setContent(next);
      // Reprendre l'écriture juste sous la photo insérée.
      const blocksAfter = splitBlocks(next);
      const lastPhoto = splitBlocks(block).at(-1) ?? block;
      const idx = blocksAfter.lastIndexOf(lastPhoto);
      if (tab === "visual") setFocusAfter(idx >= 0 ? idx : null);
      else
        requestAnimationFrame(() => {
          const el = textRef.current;
          const at = next.indexOf(lastPhoto) + lastPhoto.length;
          if (el && at > 0) {
            el.focus();
            el.setSelectionRange(Math.min(at + 2, next.length), Math.min(at + 2, next.length));
          }
        });
    }
    if (photoJob.mode === "replace") {
      if (photoJob.isCover) setCover(urls[0]);
      else setContent((current) => replacePhoto(current, photoJob.oldSrc, urls[0], result.captions[0]));
    }
    closePhotoJob();
  };

  /** Envoie des photos/vidéos glissées ou collées : les photos passent par le recadrage, les vidéos partent directement. */
  const insertFiles = async (files: File[]) => {
    const images = files.filter((f) => f.type.startsWith("image/"));
    const videos = files.filter((f) => f.type.startsWith("video/"));
    if (!images.length && !videos.length) return;
    if (!storageAvailable) {
      setUploadError(storageHelp || "Téléversement indisponible.");
      return;
    }
    for (const [i, file] of videos.entries()) {
      const url = await doUpload(file, `Vidéo${videos.length > 1 ? ` ${i + 1}/${videos.length}` : ""}`);
      if (!url) break;
      setContentAndInsert(`[[video:${url}|Légende de la vidéo]]`);
    }
    if (images.length) openBodyPhotos(images);
  };

  // Insertion à la position du curseur en tenant compte des insertions successives.
  const setContentAndInsert = (block: string) => {
    setContent((current) => {
      const el = textRef.current;
      const pos = Math.min(el?.selectionEnd ?? current.length, current.length);
      const prefix = current.slice(0, pos).replace(/\n*$/, "");
      const rest = current.slice(pos).replace(/^\n*/, "");
      const next = `${prefix}${prefix ? "\n\n" : ""}${block}\n\n${rest}`;
      const caret = next.length - rest.length;
      requestAnimationFrame(() => el?.setSelectionRange(caret, caret));
      return next;
    });
  };
  const [dragging, setDragging] = useState(false);

  const isPublished = article?.status === "publie";
  const bodyPhotos = listPhotos(content);
  const positionLabel = (blockIndex: number) => {
    const before = positionOptions(content, false).find((o) => o.value === `after:${blockIndex - 1}`);
    return blockIndex === 0 ? "au début du texte" : before ? before.label.charAt(0).toLowerCase() + before.label.slice(1) : "";
  };
  const ytPreview = video ? youtubeIdFromUrl(video) : null;

  return (
    <form onSubmit={onSubmit} className="editor" noValidate>
      {article && <input type="hidden" name="id" value={article.id} />}
      <input type="hidden" name="content" value={content} />
      <input type="hidden" name="cover_url" value={cover} />
      <input type="hidden" name="video_url" value={video} />

      <div className="editorMain">
        <div className="fm plain">
          <Field name="title" label="Titre *" full error={e.title}>
            <input id="title" name="title" value={title} onChange={(ev) => setTitle(ev.target.value)} maxLength={200} disabled={readOnly} placeholder="Un titre clair et accrocheur" className="bigInput" />
          </Field>
          <Field name="excerpt" label="Chapô (résumé affiché sous le titre) *" full error={e.excerpt} hint={`${excerpt.length}/400`}>
            <textarea id="excerpt" name="excerpt" rows={2} value={excerpt} onChange={(ev) => setExcerpt(ev.target.value)} maxLength={400} disabled={readOnly} />
          </Field>
        </div>

        <div className="editorBox">
          <div className="editorTabs" role="tablist">
            <button type="button" role="tab" aria-selected={tab === "visual"} onClick={() => setTab("visual")}>Rédiger</button>
            <button type="button" role="tab" aria-selected={tab === "write"} onClick={() => setTab("write")}>Texte brut</button>
            <button type="button" role="tab" aria-selected={tab === "preview"} onClick={() => setTab("preview")}>Aperçu</button>
          </div>
          {tab === "visual" ? (
            <>
              {!readOnly && !storageAvailable && storageHelp && (
                <p className="storageWarn" role="note">⚠ Téléversement de photos et vidéos indisponible : {storageHelp}</p>
              )}
              <p className="vbHelp">Écrivez paragraphe par paragraphe. Le bouton <b>＋</b> entre deux blocs insère une photo, une galerie, un intertitre ou une vidéo à cet endroit ; continuez ensuite d&apos;écrire juste en dessous.</p>
              <VisualEditor
                content={content}
                onChange={setContent}
                readOnly={readOnly}
                canUpload={storageAvailable && !progress}
                focusAfter={focusAfter}
                onFocusHandled={clearFocusAfter}
                onAddPhotos={(after) => pickFiles(IMAGE_ACCEPT, true, (files) => openBodyPhotos(files, after))}
                onRecrop={(src, caption) => setPhotoJob({ mode: "replace", items: [{ src: editableSrc(src), name: "photo", caption }], oldSrc: src, isCover: false, aspect: "original" })}
                onAddVideo={addVideoAt}
              />
              {e.content && <small className="err">{e.content}</small>}
            </>
          ) : tab === "write" ? (
            <>
              {!readOnly && (
                <div className="toolbar" aria-label="Mise en forme">
                  <button type="button" onClick={() => insert("**", "**", "texte en gras")} title="Gras"><b>G</b></button>
                  <button type="button" onClick={() => insert("*", "*", "texte en italique")} title="Italique"><i>I</i></button>
                  <button type="button" onClick={() => insertBlock("## Intertitre")} title="Intertitre">H2</button>
                  <button type="button" onClick={() => insertBlock("### Sous-titre")} title="Sous-titre">H3</button>
                  <button type="button" onClick={() => insertBlock("> Citation")} title="Citation">❝</button>
                  <button type="button" onClick={() => insertBlock("- Premier point\n- Deuxième point")} title="Liste">• Liste</button>
                  <button type="button" onClick={() => insert("[", "](https://)", "texte du lien")} title="Lien">🔗 Lien</button>
                  <span className="sep" />
                  <button
                    type="button"
                    disabled={!storageAvailable || !!progress}
                    title="Choisir une ou plusieurs photos depuis l'ordinateur ou le téléphone"
                    onClick={() => pickFiles(IMAGE_ACCEPT, true, openBodyPhotos)}
                  >
                    📷 Photos
                  </button>
                  <button
                    type="button"
                    disabled={!storageAvailable || !!progress}
                    title="Choisir une vidéo (MP4, WebM, MOV) depuis l'ordinateur ou le téléphone"
                    onClick={() => pick(VIDEO_ACCEPT, (file) => insertFiles([file]))}
                  >
                    🎬 Vidéo
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const url = window.prompt("Lien YouTube de la vidéo à insérer :");
                      if (url && youtubeIdFromUrl(url)) insertBlock(`[[video:https://www.youtube.com/watch?v=${youtubeIdFromUrl(url)}|Légende]]`);
                    }}
                  >
                    ▶ YouTube
                  </button>
                </div>
              )}
              {!readOnly && !storageAvailable && storageHelp && (
                <p className="storageWarn" role="note">⚠ Téléversement de photos et vidéos indisponible : {storageHelp}</p>
              )}
              <textarea
                ref={textRef}
                className={`editorText${dragging ? " dragOver" : ""}`}
                onSelect={rememberCursor}
                onKeyUp={rememberCursor}
                onClick={rememberCursor}
                onDragOver={(ev) => {
                  if (readOnly || !Array.from(ev.dataTransfer.types).includes("Files")) return;
                  ev.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(ev) => {
                  if (readOnly || !ev.dataTransfer.files.length) return;
                  ev.preventDefault();
                  setDragging(false);
                  void insertFiles(Array.from(ev.dataTransfer.files));
                }}
                onPaste={(ev) => {
                  const files = Array.from(ev.clipboardData.files);
                  if (readOnly || !files.length) return;
                  ev.preventDefault();
                  void insertFiles(files);
                }}
                value={content}
                onChange={(ev) => setContent(ev.target.value)}
                rows={22}
                disabled={readOnly}
                aria-label="Contenu de l'article"
                aria-invalid={!!e.content}
              />
              {e.content && <small className="err">{e.content}</small>}
              <details className="help">
                <summary>Aide à la mise en forme</summary>
                <ul>
                  <li><code>## Intertitre</code> — titre de partie</li>
                  <li><code>**gras**</code>, <code>*italique*</code>, <code>[texte](https://lien)</code></li>
                  <li><code>&gt; citation</code> — mise en avant turquoise</li>
                  <li>Laissez une ligne vide entre deux paragraphes.</li>
                  <li>Les boutons Photos / Vidéo envoient vos fichiers et les insèrent à l&apos;endroit du curseur. Vous pouvez aussi <b>glisser-déposer</b> des photos ou vidéos dans le texte, ou <b>coller</b> une image (Ctrl/Cmd + V).</li>
                </ul>
              </details>
            </>
          ) : (
            <div className="previewPane">
              <div className="artHead">
                <span className="catBadge static">{CATEGORIES.find((c) => c.slug === category)?.label ?? "Rubrique"}</span>
                <h1 className="hd pt">{title || "Titre de l'article"}</h1>
                {excerpt && <p className="chapo">{excerpt}</p>}
              </div>
              {video ? (
                <LiteVideo src={video} title={title} poster={cover || null} />
              ) : cover ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="artCover" src={cover} alt="" />
              ) : null}
              <div className="art"><ArticleBody content={content} title={title} /></div>
            </div>
          )}
        </div>
      </div>

      <aside className="editorSide">
        <div className="panel">
          <h3>Publication</h3>
          <FormMessage state={state} />
          {progress && (
            <div className="progress" role="status">
              <span>Envoi {progress.label.toLowerCase()}… {progress.pct}%</span>
              <i style={{ width: `${progress.pct}%` }} />
            </div>
          )}
          {uploadError && <p className="err">{uploadError}</p>}
          {!readOnly && (
            <div className="actionsCol">
              {role === "admin" ? (
                <>
                  <SubmitButton pending={pending} name="intent" value="publish" label={isPublished ? "Mettre à jour en ligne" : "Publier maintenant"} pendingLabel="Enregistrement…" />
                  {!isPublished && <SubmitButton pending={pending} className="btn ghost" name="intent" value="draft" label="Enregistrer le brouillon" pendingLabel="…" />}
                </>
              ) : (
                <>
                  <SubmitButton pending={pending} name="intent" value="submit" label={isPublished ? "Soumettre la modification" : "Soumettre à validation"} pendingLabel="Envoi…" />
                  <SubmitButton pending={pending} className="btn ghost" name="intent" value="draft" label={isPublished ? "Enregistrer sans envoyer" : "Enregistrer le brouillon"} pendingLabel="…" />
                  <p className="hint">
                    {isPublished
                      ? "La version actuelle reste en ligne : vos changements n'apparaîtront qu'après validation par un administrateur."
                      : "Votre article sera relu par un administrateur avant d'être publié."}
                  </p>
                </>
              )}
            </div>
          )}
        </div>

        <div className="panel">
          <h3>Rubrique *</h3>
          <div className="catPick">
            {CATEGORIES.map((c) => (
              <label key={c.slug} className={category === c.slug ? "on" : ""} style={{ "--c": c.color } as React.CSSProperties}>
                <input type="radio" name="category" value={c.slug} checked={category === c.slug} onChange={() => setCategory(c.slug)} disabled={readOnly} />
                {c.label}
              </label>
            ))}
          </div>
          {e.category && <small className="err">{e.category}</small>}
          {role === "admin" && (
            <label className="check" style={{ marginTop: 12 }}>
              <input type="checkbox" name="featured" defaultChecked={article?.featured} disabled={readOnly} />
              <span>Mettre à la une</span>
            </label>
          )}
        </div>

        {advanced && !readOnly && (
          <div className="panel">
            <h3>Réglages avancés</h3>
            <input type="hidden" name="advanced" value="1" />
            <label className="miniLabel" htmlFor="author_id">Auteur affiché</label>
            <select id="author_id" name="author_id" className="smallInput" defaultValue={advanced.authorId ?? ""}>
              {advanced.authorId === null && <option value="">— Rédaction —</option>}
              {advanced.authors.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
            {e.author_id && <small className="err">{e.author_id}</small>}

            <label className="miniLabel" htmlFor="published_at">Date de publication</label>
            <input id="published_at" name="published_at" type="datetime-local" className="smallInput" defaultValue={advanced.publishedAt} />
            <small className="hint">Heure de Conakry. Vide = maintenant, à la publication.</small>
            {e.published_at && <small className="err">{e.published_at}</small>}

            <label className="miniLabel" htmlFor="slug">Adresse de l&apos;article</label>
            <div className="slugField">
              <span>/articles/</span>
              <input id="slug" name="slug" defaultValue={advanced.slug} placeholder="creee-a-partir-du-titre" />
            </div>
            <small className="hint">
              {advanced.slug ? "Si vous la changez, l'ancienne adresse redirige automatiquement vers la nouvelle." : "Vide = créée à partir du titre."}
            </small>
            {e.slug && <small className="err">{e.slug}</small>}
          </div>
        )}

        <div className="panel">
          <h3>Photo principale</h3>
          {cover ? (
            <div className="coverPrev">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cover} alt="Photo principale" />
              {!readOnly && (
                <div className="btnRow">
                  {storageAvailable && (
                    <button type="button" className="linkBtn" disabled={!!progress} onClick={() => setPhotoJob({ mode: "replace", items: [{ src: editableSrc(cover), name: "photo-principale" }], oldSrc: cover, isCover: true, aspect: "16:9" })}>
                      ✂ Recadrer
                    </button>
                  )}
                  {storageAvailable && (
                    <button type="button" className="linkBtn" disabled={!!progress} onClick={() => pickFiles(IMAGE_ACCEPT, false, (files) => files[0] && setPhotoJob({ mode: "cover", items: toItems(files.slice(0, 1)) }))}>
                      Changer
                    </button>
                  )}
                  <button type="button" className="linkBtn" onClick={() => setCover("")}>Retirer</button>
                </div>
              )}
            </div>
          ) : (
            !readOnly && (
              <button
                type="button"
                className="dropBtn"
                disabled={!storageAvailable || !!progress}
                onClick={() => pickFiles(IMAGE_ACCEPT, false, (files) => files[0] && setPhotoJob({ mode: "cover", items: toItems(files.slice(0, 1)) }))}
              >
                + Ajouter la photo principale
              </button>
            )
          )}
          <p className="hint">Affichée en haut de l&apos;article et sur les cartes. Format conseillé : 16:9.</p>
          {!storageAvailable && <p className="hint">Téléversement indisponible pour l&apos;instant : collez l&apos;URL d&apos;une image.</p>}
          {!readOnly && (
            <input className="smallInput" placeholder="…ou collez l'URL d'une image (https://)" value={cover} onChange={(ev) => setCover(ev.target.value.trim())} />
          )}
          {e.cover_url && <small className="err">{e.cover_url}</small>}
        </div>

        <div className="panel">
          <h3>Photos dans l&apos;article</h3>
          {!readOnly && (
            <button type="button" className="dropBtn" disabled={!storageAvailable || !!progress} onClick={() => pickFiles(IMAGE_ACCEPT, true, openBodyPhotos)}>
              + Ajouter des photos dans le texte
            </button>
          )}
          {bodyPhotos.length === 0 ? (
            <p className="hint">Aucune photo dans le texte. Vous pourrez choisir où la placer : après le 1er paragraphe, le 2e…</p>
          ) : (
            <ul className="photoList">
              {bodyPhotos.map((ph, i) => (
                <li key={`${ph.src}-${i}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={ph.src} alt="" />
                  <div>
                    <small>{ph.kind === "gallery" ? "Galerie" : "Photo"} · {positionLabel(ph.blockIndex)}</small>
                    {!readOnly && (
                      <div className="btnRow">
                        {storageAvailable && (
                          <button type="button" className="linkBtn" disabled={!!progress} onClick={() => setPhotoJob({ mode: "replace", items: [{ src: editableSrc(ph.src), name: "photo", caption: ph.kind === "img" ? ph.caption : "" }], oldSrc: ph.src, isCover: false, aspect: "original" })}>
                            ✂ Recadrer
                          </button>
                        )}
                        <select
                          className="miniSelect"
                          value=""
                          aria-label="Déplacer la photo"
                          onChange={(ev) => ev.target.value && setContent((c) => movePhotoBlock(c, ph.blockIndex, ev.target.value))}
                        >
                          <option value="">Déplacer…</option>
                          {positionOptions(content, false)
                            .filter((o) => o.value !== `after:${ph.blockIndex}` && o.value !== `after:${ph.blockIndex - 1}`)
                            .map((o) => (
                              <option key={o.value} value={o.value}>{o.label}</option>
                            ))}
                        </select>
                        <button type="button" className="linkBtn danger" onClick={() => setContent((c) => removePhoto(c, ph.src))}>Retirer</button>
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="panel">
          <h3>Vidéo principale</h3>
          {channelVideos.length > 0 && !readOnly && (
            <>
              <label className="miniLabel" htmlFor="yt-pick">Choisir une vidéo de la chaîne YouTube</label>
              <select
                id="yt-pick"
                className="smallInput"
                value={ytPreview && channelVideos.some((v) => v.id === ytPreview) ? ytPreview : ""}
                onChange={(ev) => setVideo(ev.target.value ? `https://www.youtube.com/watch?v=${ev.target.value}` : "")}
              >
                <option value="">— Aucune —</option>
                {channelVideos.map((v) => (
                  <option key={v.id} value={v.id}>{v.title.slice(0, 80)}</option>
                ))}
              </select>
            </>
          )}
          {!readOnly && (
            <>
              <label className="miniLabel" htmlFor="video-url">…ou un lien YouTube / fichier vidéo</label>
              <input id="video-url" className="smallInput" placeholder="https://youtu.be/…" value={video} onChange={(ev) => setVideo(ev.target.value.trim())} />
              <button
                type="button"
                className="dropBtn"
                disabled={!storageAvailable || !!progress}
                onClick={() => pick(VIDEO_ACCEPT, async (file) => {
                  const url = await doUpload(file, "Vidéo");
                  if (url) setVideo(url);
                })}
              >
                + Téléverser une vidéo
              </button>
            </>
          )}
          {video && (
            <div style={{ marginTop: 10 }}>
              <LiteVideo src={video} title="Aperçu" />
              {!readOnly && <button type="button" className="linkBtn" onClick={() => setVideo("")}>Retirer la vidéo</button>}
            </div>
          )}
          {e.video_url && <small className="err">{e.video_url}</small>}
        </div>
      </aside>

      {photoJob &&
        createPortal(
          <PhotoDialog
            items={photoJob.items}
            mode={photoJob.mode}
            title={photoJob.mode === "cover" ? "Photo principale" : photoJob.mode === "replace" ? "Recadrer la photo" : "Ajouter des photos dans l'article"}
            defaultAspect={photoJob.mode === "cover" ? "16:9" : photoJob.mode === "replace" ? photoJob.aspect : "original"}
            positions={photoJob.mode === "body" ? photoJob.positions : undefined}
            defaultPosition={photoJob.mode === "body" ? photoJob.defaultPosition : undefined}
            onCancel={closePhotoJob}
            onDone={finishPhotoJob}
          />,
          document.body
        )}
    </form>
  );
}
