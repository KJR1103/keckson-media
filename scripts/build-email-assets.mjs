// Génère les images intégrées aux e-mails (logo + illustrations) en base64.
// Usage : node scripts/build-email-assets.mjs
import sharp from "sharp";
import { writeFileSync } from "node:fs";

const TU = "#18bda5";
const BL = "#102d9b";
const BG = "#07111d";

const frame = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${BL}"/><stop offset="1" stop-color="${TU}"/></linearGradient>
  </defs>
  <circle cx="120" cy="120" r="112" fill="url(#g)"/>
  <circle cx="120" cy="120" r="98" fill="${BG}" opacity="0.92"/>
  <circle cx="120" cy="120" r="112" fill="none" stroke="#ffffff" stroke-opacity="0.15" stroke-width="2"/>
  ${inner}
</svg>`;

const icons = {
  talent: frame(`
    <rect x="98" y="58" width="44" height="76" rx="22" fill="${TU}"/>
    <path d="M80 116c0 24 18 40 40 40s40-16 40-40" fill="none" stroke="#f4f7fa" stroke-width="9" stroke-linecap="round"/>
    <path d="M120 156v26M98 182h44" stroke="#f4f7fa" stroke-width="9" stroke-linecap="round"/>
    <path d="M170 64l5 11 12 2-9 8 2 12-10-6-11 6 2-12-9-8 12-2z" fill="#f2b134"/>`),
  partner: frame(`
    <path d="M52 124l30-30 24 10 24-14 34 32" fill="none" stroke="${TU}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M90 142l18 16c6 5 13 4 18-1l42-40" fill="none" stroke="#f4f7fa" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M106 128l16 14M122 116l18 16" stroke="#f4f7fa" stroke-width="8" stroke-linecap="round"/>
    <circle cx="120" cy="70" r="9" fill="#f2b134"/>`),
  contact: frame(`
    <rect x="58" y="78" width="124" height="86" rx="12" fill="none" stroke="#f4f7fa" stroke-width="9"/>
    <path d="M62 86l58 44 58-44" fill="none" stroke="${TU}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="176" cy="78" r="16" fill="#e0245e"/>`),
  article: frame(`
    <rect x="62" y="62" width="116" height="116" rx="12" fill="none" stroke="#f4f7fa" stroke-width="9"/>
    <rect x="80" y="82" width="38" height="34" rx="4" fill="${TU}"/>
    <path d="M132 86h28M132 104h28M80 134h80M80 152h56" stroke="#f4f7fa" stroke-width="8" stroke-linecap="round"/>`),
  check: frame(`<path d="M76 124l28 28 60-64" fill="none" stroke="${TU}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>`),
};

const out = {};
for (const [name, svg] of Object.entries(icons)) {
  const png = await sharp(Buffer.from(svg)).resize(120, 120).png().toBuffer();
  out[name] = png.toString("base64");
}

out.logo = (
  await sharp("public/logo-keckson.jpg")
    .extract({ left: 150, top: 150, width: 870, height: 960 })
    .resize(180)
    .jpeg({ quality: 82 })
    .toBuffer()
).toString("base64");

// Bannière : visuel d'accueil assombri, au format e-mail.
out.banner = (
  await sharp("public/hero-keckson.jpg")
    .resize(1200, 400, { fit: "cover", position: "centre" })
    .modulate({ brightness: 0.85 })
    .jpeg({ quality: 70 })
    .toBuffer()
).toString("base64");

const lines = Object.entries(out).map(([k, v]) => `  ${k}: "${v}",`).join("\n");
writeFileSync(
  "src/lib/server/email-assets.ts",
  `// Fichier généré par scripts/build-email-assets.mjs — ne pas modifier à la main.\nexport const EMAIL_ASSETS = {\n${lines}\n} as const;\n\nexport type EmailAssetName = keyof typeof EMAIL_ASSETS;\n`
);
console.log("OK", Object.fromEntries(Object.entries(out).map(([k, v]) => [k, Math.round((v.length * 3) / 4 / 1024) + " Ko"])));
