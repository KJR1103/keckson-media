"use client";

import { useEffect, useRef, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";

/** Formats proposés au recadrage. « original » garde les proportions de la photo. */
const ASPECTS = [
  { key: "original", label: "Original" },
  { key: "16:9", label: "16:9", value: 16 / 9 },
  { key: "4:3", label: "4:3", value: 4 / 3 },
  { key: "1:1", label: "Carré", value: 1 },
  { key: "4:5", label: "Portrait 4:5", value: 4 / 5 },
  { key: "3:4", label: "Portrait 3:4", value: 3 / 4 },
] as const;
export type AspectKey = (typeof ASPECTS)[number]["key"];

export interface PhotoInput {
  /** Adresse affichable dans le navigateur (blob: pour un fichier local, ou route proxy pour une photo en ligne). */
  src: string;
  name: string;
  caption?: string;
}

export interface PhotoResult {
  files: File[];
  captions: string[];
  position: string;
  asGallery: boolean;
}

interface ItemState {
  aspect: AspectKey;
  crop: { x: number; y: number };
  zoom: number;
  rotation: number; // quarts de tour (multiple de 90)
  straighten: number; // redressement fin, en degrés
  area: Area | null;
  touched: boolean; // l'utilisateur a déplacé ou zoomé l'image
  natural: number | null; // proportions d'origine
  caption: string;
}

interface Props {
  items: PhotoInput[];
  mode: "body" | "cover" | "replace";
  title: string;
  defaultAspect?: AspectKey;
  positions?: { value: string; label: string }[];
  defaultPosition?: string;
  onCancel: () => void;
  onDone: (result: PhotoResult) => void | Promise<void>;
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Impossible de lire cette photo."));
    img.src = src;
  });
}

/** Zone de recadrage centrée par défaut, pour une photo que l'on n'a pas ouverte. */
function centeredArea(width: number, height: number, aspect: number | null): Area {
  if (!aspect) return { x: 0, y: 0, width, height };
  if (width / height > aspect) {
    const w = Math.round(height * aspect);
    return { x: Math.round((width - w) / 2), y: 0, width: w, height };
  }
  const h = Math.round(width / aspect);
  return { x: 0, y: Math.round((height - h) / 2), width, height: h };
}

/** Applique rotation et recadrage dans un canvas et renvoie un fichier JPEG (2400 px max). */
async function exportPhoto(src: string, name: string, state: ItemState, aspect: number | null): Promise<File> {
  const image = await loadImage(src);
  const rotation = state.rotation + state.straighten;
  const rad = (rotation * Math.PI) / 180;
  const sin = Math.abs(Math.sin(rad));
  const cos = Math.abs(Math.cos(rad));
  const boxW = Math.round(image.naturalWidth * cos + image.naturalHeight * sin);
  const boxH = Math.round(image.naturalWidth * sin + image.naturalHeight * cos);

  const rotated = document.createElement("canvas");
  rotated.width = boxW;
  rotated.height = boxH;
  const rctx = rotated.getContext("2d");
  if (!rctx) throw new Error("Recadrage impossible sur ce navigateur.");
  rctx.translate(boxW / 2, boxH / 2);
  rctx.rotate(rad);
  rctx.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);

  // Sans déplacement ni zoom : toute la photo (ou le plus grand cadre centré au format choisi).
  const area = state.touched && state.area ? state.area : centeredArea(boxW, boxH, aspect);
  const scale = Math.min(1, 2400 / Math.max(area.width, area.height));
  const out = document.createElement("canvas");
  out.width = Math.max(1, Math.round(area.width * scale));
  out.height = Math.max(1, Math.round(area.height * scale));
  const ctx = out.getContext("2d");
  if (!ctx) throw new Error("Recadrage impossible sur ce navigateur.");
  ctx.fillStyle = "#ffffff"; // fond blanc pour les PNG transparents
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(rotated, area.x, area.y, area.width, area.height, 0, 0, out.width, out.height);
  const blob = await new Promise<Blob | null>((resolve) => out.toBlob(resolve, "image/jpeg", 0.88));
  if (!blob) throw new Error("Recadrage impossible sur ce navigateur.");
  const base = name.replace(/\.[^.]+$/, "").slice(0, 60) || "photo";
  return new File([blob], `${base}.jpg`, { type: "image/jpeg" });
}

export default function PhotoDialog({ items, mode, title, defaultAspect = "original", positions, defaultPosition, onCancel, onDone }: Props) {
  const [index, setIndex] = useState(0);
  const [states, setStates] = useState<ItemState[]>(() =>
    items.map((it) => ({
      aspect: defaultAspect,
      crop: { x: 0, y: 0 },
      zoom: 1,
      rotation: 0,
      straighten: 0,
      area: null,
      touched: false,
      natural: null,
      caption: it.caption ?? "",
    }))
  );
  const [position, setPosition] = useState(defaultPosition ?? positions?.[0]?.value ?? "end");
  const [asGallery, setAsGallery] = useState(items.length > 1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dialogRef = useRef<HTMLDivElement>(null);

  const current = states[index];
  const update = (patch: Partial<ItemState>, i = index) => setStates((all) => all.map((s, k) => (k === i ? { ...s, ...patch } : s)));
  const aspectValue = (s: ItemState) => {
    const found = ASPECTS.find((a) => a.key === s.aspect);
    if (found && "value" in found) return found.value;
    if (!s.natural) return null;
    // Une photo tournée d'un quart de tour échange largeur et hauteur.
    return s.rotation % 180 === 0 ? s.natural : 1 / s.natural;
  };

  useEffect(() => {
    dialogRef.current?.focus();
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === "Escape" && !busy) onCancel();
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [busy, onCancel]);

  const confirm = async () => {
    setBusy(true);
    setError("");
    try {
      const files: File[] = [];
      for (const [i, item] of items.entries()) {
        let state = states[i];
        if (state.natural === null) {
          // Photo jamais affichée : on lit ses proportions pour un recadrage centré.
          const img = await loadImage(item.src);
          state = { ...state, natural: img.naturalWidth / img.naturalHeight };
        }
        files.push(await exportPhoto(item.src, item.name, state, aspectValue(state)));
      }
      await onDone({ files, captions: states.map((s) => s.caption.trim()), position, asGallery: asGallery && items.length > 1 });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur pendant la préparation des photos.");
      setBusy(false);
    }
  };

  const aspect = aspectValue(current) ?? 4 / 3;
  const confirmLabel = mode === "cover" ? "Utiliser comme photo principale" : mode === "replace" ? "Remplacer la photo" : items.length > 1 ? `Insérer les ${items.length} photos` : "Insérer la photo";

  return (
    <div className="photoDialogBackdrop" onMouseDown={(ev) => ev.target === ev.currentTarget && !busy && onCancel()}>
      <div className="photoDialog" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={dialogRef}>
        <header className="pdHead">
          <h2>{title}</h2>
          {items.length > 1 && <span className="mutedText">Photo {index + 1} / {items.length}</span>}
          <button type="button" className="pdClose" onClick={onCancel} disabled={busy} aria-label="Fermer">✕</button>
        </header>

        <div className="pdCrop">
          <Cropper
            key={index}
            image={items[index].src}
            crop={current.crop}
            zoom={current.zoom}
            rotation={current.rotation + current.straighten}
            aspect={aspect}
            minZoom={1}
            maxZoom={5}
            showGrid
            objectFit="contain"
            onCropChange={(crop) => update({ crop })}
            onZoomChange={(zoom) => update({ zoom })}
            onInteractionStart={() => update({ touched: true })}
            onCropComplete={(_, area) => update({ area })}
            onMediaLoaded={(m) => current.natural === null && update({ natural: m.naturalWidth / m.naturalHeight })}
          />
        </div>

        {items.length > 1 && (
          <div className="pdThumbs" role="tablist" aria-label="Photos sélectionnées">
            {items.map((it, i) => (
              <button key={it.src} type="button" role="tab" aria-selected={i === index} onClick={() => setIndex(i)} title={it.name}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={it.src} alt="" />
              </button>
            ))}
          </div>
        )}

        <div className="pdControls">
          <div className="pdRow" role="group" aria-label="Format">
            <span className="pdLabel">Format</span>
            <div className="pdChips">
              {ASPECTS.map((a) => (
                <button key={a.key} type="button" aria-pressed={current.aspect === a.key} onClick={() => update({ aspect: a.key, crop: { x: 0, y: 0 }, zoom: 1, area: null, touched: false })}>
                  {a.label}
                </button>
              ))}
            </div>
          </div>
          <label className="pdRow">
            <span className="pdLabel">Zoom</span>
            <input type="range" min={1} max={5} step={0.01} value={current.zoom} onChange={(ev) => update({ zoom: Number(ev.target.value), touched: true })} />
          </label>
          <div className="pdRow">
            <span className="pdLabel">Rotation</span>
            <div className="pdChips">
              <button type="button" onClick={() => update({ rotation: (current.rotation + 270) % 360, area: null, crop: { x: 0, y: 0 }, zoom: 1, touched: false })} title="Tourner à gauche">↺ 90°</button>
              <button type="button" onClick={() => update({ rotation: (current.rotation + 90) % 360, area: null, crop: { x: 0, y: 0 }, zoom: 1, touched: false })} title="Tourner à droite">↻ 90°</button>
            </div>
            <input
              type="range"
              min={-15}
              max={15}
              step={0.5}
              value={current.straighten}
              onChange={(ev) => update({ straighten: Number(ev.target.value) })}
              aria-label="Redresser"
              title="Redresser"
            />
            <small className="mutedText">{current.straighten > 0 ? "+" : ""}{current.straighten}°</small>
          </div>
          <div className="pdRow">
            <button type="button" className="linkBtn" onClick={() => update({ crop: { x: 0, y: 0 }, zoom: 1, rotation: 0, straighten: 0, area: null, touched: false, aspect: defaultAspect })}>
              Réinitialiser cette photo
            </button>
            {items.length > 1 && (
              <button type="button" className="linkBtn" onClick={() => setStates((all) => all.map((s) => ({ ...s, aspect: current.aspect, crop: { x: 0, y: 0 }, zoom: 1, area: null, touched: false })))}>
                Appliquer ce format à toutes
              </button>
            )}
          </div>

          {mode !== "cover" && (!asGallery || items.length === 1) && (
            <label className="pdRow">
              <span className="pdLabel">Légende</span>
              <input className="smallInput" value={current.caption} onChange={(ev) => update({ caption: ev.target.value })} placeholder="Facultatif : texte affiché sous la photo (crédit, lieu…)" maxLength={200} />
            </label>
          )}

          {mode === "body" && items.length > 1 && (
            <div className="pdRow" role="radiogroup" aria-label="Disposition">
              <span className="pdLabel">Disposition</span>
              <div className="pdChips">
                <button type="button" aria-pressed={asGallery} onClick={() => setAsGallery(true)}>Côte à côte (galerie)</button>
                <button type="button" aria-pressed={!asGallery} onClick={() => setAsGallery(false)}>Les unes sous les autres</button>
              </div>
            </div>
          )}
          {mode === "body" && items.length > 1 && asGallery && (
            <label className="pdRow">
              <span className="pdLabel">Légende</span>
              <input className="smallInput" value={states[0].caption} onChange={(ev) => update({ caption: ev.target.value }, 0)} placeholder="Facultatif : légende de la galerie" maxLength={200} />
            </label>
          )}

          {mode === "body" && positions && (
            <label className="pdRow">
              <span className="pdLabel">Emplacement</span>
              <select className="smallInput" value={position} onChange={(ev) => setPosition(ev.target.value)}>
                {positions.map((p) => (
                  <option key={p.value} value={p.value}>{p.label}</option>
                ))}
              </select>
            </label>
          )}
        </div>

        {error && <p className="err" role="alert">{error}</p>}
        <footer className="pdFoot">
          <button type="button" className="btn ghost" onClick={onCancel} disabled={busy}>Annuler</button>
          {items.length > 1 && index < items.length - 1 && (
            <button type="button" className="btn ghost" onClick={() => setIndex(index + 1)} disabled={busy}>Photo suivante →</button>
          )}
          <button type="button" className="btn" onClick={confirm} disabled={busy} aria-busy={busy}>
            {busy ? "Préparation…" : confirmLabel}
          </button>
        </footer>
      </div>
    </div>
  );
}
