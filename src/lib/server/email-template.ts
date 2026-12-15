import "server-only";
import type { EmailAssetName } from "./email-assets";
import { SITE_URL } from "@/lib/seo";

export interface EmailRow {
  label: string;
  value: string | null | undefined;
  /** Rendre la valeur comme lien (mailto:, tel:, https:) */
  href?: string;
  long?: boolean;
}

export interface EmailSection {
  heading: string;
  rows: EmailRow[];
}

export interface EmailContent {
  preheader: string;
  badge: string;
  title: string;
  intro: string;
  icon: EmailAssetName;
  accent?: string;
  sections: EmailSection[];
  cta?: { label: string; url: string };
  note?: string;
  photoCid?: string;
}

const C = {
  bg: "#eef2f6",
  card: "#ffffff",
  dark: "#07111d",
  text: "#14202e",
  muted: "#5b6b7f",
  line: "#e3e9f0",
  tu: "#18bda5",
  blue: "#102d9b",
};

export function esc(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function nl2br(value: string) {
  return esc(value).replace(/\n/g, "<br>");
}

function row(r: EmailRow) {
  const value = r.value?.trim();
  if (!value) return "";
  const safeHref = r.href && /^(https:|mailto:|tel:)/i.test(r.href) ? r.href : undefined;
  const rendered = safeHref
    ? `<a href="${esc(safeHref)}" style="color:${C.blue};text-decoration:none;font-weight:600">${esc(value)}</a>`
    : nl2br(value);
  if (r.long) {
    return `<tr><td colspan="2" style="padding:12px 0 4px;font:600 11px/1.4 Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:${C.muted}">${esc(r.label)}</td></tr>
<tr><td colspan="2" style="padding:0 0 14px;border-bottom:1px solid ${C.line}"><div style="padding:14px 16px;background:#f6f9fb;border-left:3px solid ${C.tu};border-radius:6px;font:15px/1.6 Arial,sans-serif;color:${C.text}">${rendered}</div></td></tr>`;
  }
  return `<tr>
<td valign="top" style="width:38%;padding:11px 12px 11px 0;border-bottom:1px solid ${C.line};font:600 12px/1.4 Arial,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:${C.muted}">${esc(r.label)}</td>
<td valign="top" style="padding:11px 0;border-bottom:1px solid ${C.line};font:15px/1.5 Arial,sans-serif;color:${C.text}">${rendered}</td>
</tr>`;
}

export function renderEmail(content: EmailContent): { html: string; text: string } {
  const accent = content.accent ?? C.tu;
  const sections = content.sections
    .map((s) => {
      const rows = s.rows.map(row).join("");
      if (!rows) return "";
      return `<tr><td style="padding:22px 32px 4px">
<div style="font:700 13px/1.3 Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:${accent};padding-bottom:8px;border-bottom:2px solid ${accent};display:inline-block">${esc(s.heading)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:6px">${rows}</table>
</td></tr>`;
    })
    .join("");

  const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(content.title)}</title></head>
<body style="margin:0;padding:0;background:${C.bg}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(content.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.bg}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:${C.card};border-radius:16px;overflow:hidden;box-shadow:0 8px 30px rgba(7,17,29,.08)">
  <tr><td style="background:${C.dark};padding:18px 28px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
      <td valign="middle" style="width:64px"><img src="cid:logo" width="56" height="60" alt="Keckson Media" style="display:block;border-radius:8px;background:#fff"></td>
      <td valign="middle" style="padding-left:14px;font:700 18px/1.2 Arial,sans-serif;letter-spacing:.12em;color:#f4f7fa">KECKSON MEDIA<div style="font:400 12px/1.4 Arial,sans-serif;letter-spacing:.04em;color:#a7b4c5">La voix de la culture. 1er sur les news.</div></td>
    </tr></table>
  </td></tr>
  <tr><td style="background:${C.dark}"><img src="cid:banner" width="600" alt="" style="display:block;width:100%;height:auto;opacity:.9"></td></tr>
  <tr><td style="height:4px;background:linear-gradient(90deg,${C.blue},${accent});background-color:${accent}"></td></tr>
  <tr><td style="padding:30px 32px 6px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
      <td valign="top" style="width:76px"><img src="cid:${content.icon}" width="64" height="64" alt="" style="display:block"></td>
      <td valign="top" style="padding-left:16px">
        <span style="display:inline-block;padding:4px 10px;border-radius:4px;background:${accent};color:#07111d;font:700 11px/1.2 Arial,sans-serif;letter-spacing:.1em;text-transform:uppercase">${esc(content.badge)}</span>
        <h1 style="margin:10px 0 8px;font:800 24px/1.25 Arial,sans-serif;color:${C.text}">${esc(content.title)}</h1>
        <p style="margin:0;font:15px/1.6 Arial,sans-serif;color:${C.muted}">${esc(content.intro)}</p>
      </td>
    </tr></table>
  </td></tr>
  ${content.photoCid ? `<tr><td style="padding:18px 32px 0"><img src="cid:${content.photoCid}" alt="Photo jointe" style="display:block;max-width:100%;max-height:320px;border-radius:12px"></td></tr>` : ""}
  ${sections}
  ${content.cta ? `<tr><td style="padding:26px 32px 8px"><a href="${esc(content.cta.url)}" style="display:inline-block;padding:13px 22px;border-radius:999px;background:${accent};color:#07111d;font:700 14px/1 Arial,sans-serif;text-decoration:none">${esc(content.cta.label)} →</a></td></tr>` : ""}
  ${content.note ? `<tr><td style="padding:14px 32px 0;font:13px/1.6 Arial,sans-serif;color:${C.muted}">${esc(content.note)}</td></tr>` : ""}
  <tr><td style="padding:28px 32px 26px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid ${C.line}"><tr>
      <td style="padding-top:16px;font:12px/1.6 Arial,sans-serif;color:${C.muted}">Message envoyé automatiquement depuis <a href="${SITE_URL}" style="color:${C.blue};text-decoration:none">${esc(SITE_URL.replace(/^https?:\/\//, ""))}</a><br>© ${new Date().getFullYear()} Keckson Media · Conakry, Guinée</td>
    </tr></table>
  </td></tr>
</table>
</td></tr></table>
</body></html>`;

  const text = [
    `KECKSON MEDIA — ${content.badge}`,
    "",
    content.title,
    content.intro,
    "",
    ...content.sections.flatMap((s) => [
      `== ${s.heading} ==`,
      ...s.rows.filter((r) => r.value?.trim()).map((r) => `${r.label} : ${r.value?.trim()}`),
      "",
    ]),
    content.cta ? `${content.cta.label} : ${content.cta.url}` : "",
    content.note ?? "",
  ].join("\n");

  return { html, text };
}

export const INLINE_BASE: EmailAssetName[] = ["logo", "banner"];
