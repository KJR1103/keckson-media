"use client";

import { useRef, useState } from "react";
import { saveArticle } from "@/app/admin/actions";
import { CATEGORIES } from "@/lib/categories";
import { youtubeIdFromUrl } from "@/lib/content";
import ArticleBody from "@/components/ArticleBody";
import LiteVideo from "@/components/LiteVideo";
import { Field, FormMessage, SubmitButton, useServerForm } from "@/components/forms/FormBits";
import { uploadMedia } from "./upload";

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
const altFrom = (name: string) => name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").replace(/[\[\]]/g, "");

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
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [progress, setProgress] = useState<{ label: string; pct: number } | null>(null);
  const [uploadError, setUploadError] = useState("");
  const textRef = useRef<HTMLTextAreaElement>(null);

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

  const doUpload = async (file: File, label: string) => {
    setUploadError("");
    setProgress({ label, pct: 0 });
    try {
      const url = await uploadMedia(file, blobEnabled, (pct) => setProgress({ label, pct }));
      return url;
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Échec de l'envoi du fichier.");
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

  /** Envoie des photos/vidéos et les insère dans le texte (boutons, glisser-déposer, coller). */
  const insertFiles = async (files: File[]) => {
    const media = files.filter((f) => f.type.startsWith("image/") || f.type.startsWith("video/"));
    if (!media.length) return;
    if (!storageAvailable) {
      setUploadError(storageHelp || "Téléversement indisponible.");
      return;
    }
    for (const [i, file] of media.entries()) {
      const isVideo = file.type.startsWith("video/");
      const label = `${isVideo ? "Vidéo" : "Photo"}${media.length > 1 ? ` ${i + 1}/${media.length}` : ""}`;
      const url = await doUpload(file, label);
      if (!url) break;
      setContentAndInsert(isVideo ? `[[video:${url}|Légende de la vidéo]]` : `![${altFrom(file.name)}](${url})`);
    }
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
            <button type="button" role="tab" aria-selected={tab === "write"} onClick={() => setTab("write")}>Rédiger</button>
            <button type="button" role="tab" aria-selected={tab === "preview"} onClick={() => setTab("preview")}>Aperçu</button>
          </div>
          {tab === "write" ? (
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
                    onClick={() => pick(IMAGE_ACCEPT, (file) => insertFiles([file]), true)}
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
          <h3>Image de couverture</h3>
          {cover ? (
            <div className="coverPrev">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cover} alt="Couverture" />
              {!readOnly && <button type="button" className="linkBtn" onClick={() => setCover("")}>Retirer</button>}
            </div>
          ) : (
            !readOnly && (
              <button
                type="button"
                className="dropBtn"
                disabled={!storageAvailable || !!progress}
                onClick={() => pick(IMAGE_ACCEPT, async (file) => {
                  const url = await doUpload(file, "Couverture");
                  if (url) setCover(url);
                })}
              >
                + Ajouter une photo
              </button>
            )
          )}
          {!storageAvailable && <p className="hint">Téléversement indisponible pour l&apos;instant : collez l&apos;URL d&apos;une image.</p>}
          {!readOnly && (
            <input className="smallInput" placeholder="…ou collez l'URL d'une image (https://)" value={cover} onChange={(ev) => setCover(ev.target.value.trim())} />
          )}
          {e.cover_url && <small className="err">{e.cover_url}</small>}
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
    </form>
  );
}
