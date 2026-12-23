"use client";

import { useEffect, useMemo, useRef, useState } from "react";

export interface ChartPoint {
  t: string;
  visitors: number;
  /** null : non connu pour ce jour. */
  pageviews: number | null;
}

const PAD = { top: 16, right: 12, bottom: 30, left: 44 };

function niceMax(v: number) {
  if (v <= 5) return 5;
  const pow = 10 ** Math.floor(Math.log10(v));
  const n = v / pow;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * pow;
}

/** Courbe d'audience (visiteurs ou pages vues) avec infobulle au survol et au toucher. */
export default function AnalyticsChart({ points: all, granularity }: { points: ChartPoint[]; granularity: "hour" | "day" | "month" }) {
  const [metric, setMetric] = useState<"visitors" | "pageviews">("visitors");
  const points = metric === "pageviews" ? all.filter((p) => p.pageviews !== null) : all;
  const missing = points.length < all.length;
  const [hover, setHover] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  // Dessin à la taille réelle : les textes ne sont ni écrasés ni étirés, même sur téléphone.
  const [{ w: W, h: H }, setSize] = useState({ w: 1000, h: 280 });
  const empty = points.length === 0;
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const observer = new ResizeObserver(() => {
      const { width, height } = svg.getBoundingClientRect();
      if (width > 0 && height > 0) setSize({ w: Math.round(width), h: Math.round(height) });
    });
    observer.observe(svg);
    return () => observer.disconnect();
  }, [empty]);

  const fmt = useMemo(() => {
    const opts: Intl.DateTimeFormatOptions =
      granularity === "hour" ? { hour: "2-digit", minute: "2-digit" } : granularity === "month" ? { month: "long", year: "numeric" } : { weekday: "short", day: "numeric", month: "short" };
    return new Intl.DateTimeFormat("fr-FR", { ...opts, timeZone: "Africa/Conakry" });
  }, [granularity]);
  const axisFmt = useMemo(() => {
    const opts: Intl.DateTimeFormatOptions = granularity === "hour" ? { hour: "2-digit" } : granularity === "month" ? { month: "short" } : { day: "numeric", month: "short" };
    return new Intl.DateTimeFormat("fr-FR", { ...opts, timeZone: "Africa/Conakry" });
  }, [granularity]);

  if (all.length === 0) {
    return <p className="anEmpty">Aucune visite enregistrée sur cette période.</p>;
  }

  const val = (p: ChartPoint) => p[metric] ?? 0;
  const values = points.map(val);
  const max = niceMax(Math.max(...values, 1));
  const iw = W - PAD.left - PAD.right;
  const ih = H - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (points.length === 1 ? iw / 2 : (i / (points.length - 1)) * iw);
  const y = (v: number) => PAD.top + ih - (v / max) * ih;
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(val(p)).toFixed(1)}`).join(" ");
  const area = `${line} L${x(points.length - 1).toFixed(1)},${PAD.top + ih} L${x(0).toFixed(1)},${PAD.top + ih} Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(max * f));
  const labelEvery = Math.max(1, Math.ceil(points.length / Math.max(3, Math.min(8, Math.floor(iw / 62)))));

  const onMove = (ev: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const px = ((ev.clientX - rect.left) / rect.width) * W;
    const i = points.length === 1 ? 0 : Math.round(((px - PAD.left) / iw) * (points.length - 1));
    setHover(Math.max(0, Math.min(points.length - 1, i)));
  };

  const hp = hover !== null ? points[hover] : null;
  return (
    <div className="anChart">
      <div className="anChartTabs" role="tablist" aria-label="Mesure affichée">
        <button type="button" role="tab" aria-selected={metric === "visitors"} onClick={() => { setHover(null); setMetric("visitors"); }}>Visiteurs</button>
        <button type="button" role="tab" aria-selected={metric === "pageviews"} onClick={() => { setHover(null); setMetric("pageviews"); }}>Pages vues</button>
      </div>
      <div className="anChartBox">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={`Évolution des ${metric === "visitors" ? "visiteurs" : "pages vues"}`}
          onPointerMove={onMove}
          onPointerDown={onMove}
          onPointerLeave={() => setHover(null)}
        >
          <defs>
            <linearGradient id="anFill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--tu)" stopOpacity="0.35" />
              <stop offset="100%" stopColor="var(--tu)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="anGrid" />
              <text x={PAD.left - 8} y={y(t) + 4} className="anAxis" textAnchor="end">{t.toLocaleString("fr-FR")}</text>
            </g>
          ))}
          {points.map((p, i) =>
            // Dates régulières, plus la dernière seulement si elle ne touche pas la précédente.
            i % labelEvery === 0 || (i === points.length - 1 && ((i % labelEvery) * iw) / (points.length - 1) >= 75) ? (
              <text key={p.t} x={x(i)} y={H - 8} className="anAxis" textAnchor={i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"}>
                {axisFmt.format(new Date(p.t))}
              </text>
            ) : null
          )}
          <path d={area} fill="url(#anFill)" className="anArea" />
          <path d={line} className="anLine" vectorEffect="non-scaling-stroke" />
          {hp && hover !== null && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + ih} className="anCursor" vectorEffect="non-scaling-stroke" />
              <circle cx={x(hover)} cy={y(val(hp))} r="5" className="anDot" vectorEffect="non-scaling-stroke" />
            </g>
          )}
        </svg>
        {hp && hover !== null && (
          <div className="anTip" style={{ left: `${(x(hover) / W) * 100}%` }} role="status">
            <b>{fmt.format(new Date(hp.t))}</b>
            <span><i className="anDotV" /> {hp.visitors.toLocaleString("fr-FR")} visiteurs</span>
            {hp.pageviews !== null && <span><i className="anDotP" /> {hp.pageviews.toLocaleString("fr-FR")} pages vues</span>}
          </div>
        )}
      </div>
      {missing && <p className="anEmpty">Pages vues par jour non relevées du 18 au 22 décembre 2026 : ces jours ne sont pas tracés.</p>}
    </div>
  );
}
