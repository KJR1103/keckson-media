export interface Category {
  slug: string;
  label: string;
  color: string;
  description: string;
  /** Mots-clés utilisés pour classer automatiquement les vidéos YouTube. */
  keywords: RegExp;
}

export const CATEGORIES: Category[] = [
  {
    slug: "politique",
    label: "Politique",
    color: "#4f7cff",
    description: "Gouvernance, institutions, élections et vie publique en Guinée et en Afrique.",
    keywords: /politi|gouvern|ministr|président|élection|elect|assembl|cnt|transition|référendum|parti/i,
  },
  {
    slug: "economie",
    label: "Économie",
    color: "#f2b134",
    description: "Entreprises, emploi, marchés, mines et entrepreneuriat.",
    keywords: /économ|econom|entrepr|business|march[ée]|mine|bauxite|banque|franc guinéen|emploi|commerce/i,
  },
  {
    slug: "societe",
    label: "Société",
    color: "#a879ff",
    description: "La vie quotidienne, les communautés, la jeunesse et les grands débats.",
    keywords: /société|societe|jeunes|jeunesse|femme|famille|religion|quartier|communaut|solidarit/i,
  },
  {
    slug: "sport",
    label: "Sport",
    color: "#22c55e",
    description: "Football, Syli national, championnats et athlètes guinéens.",
    keywords: /sport|foot|syli|match|ligue|can\b|coupe|but\b|basket|athl|boxe|lutte|champion/i,
  },
  {
    slug: "culture",
    label: "Culture",
    color: "#18bda5",
    description: "Arts, cinéma, littérature, patrimoine et traditions.",
    keywords: /culture|cinéma|cinema|film|théâtre|theatre|livre|art\b|artiste|patrimoine|tradition|rencontre/i,
  },
  {
    slug: "musique",
    label: "Musique",
    color: "#ff5c8a",
    description: "Sorties, clips, concerts, classements et artistes.",
    keywords: /musique|music|clip|son\b|album|single|concert|hit\s*10|rap|afro|chanteu|freestyle|feat/i,
  },
  {
    slug: "showbiz",
    label: "Showbiz",
    color: "#ff8a3d",
    description: "People, événements, mode et coulisses du showbiz.",
    keywords: /showbiz|people|star|célébr|celebr|buzz|mode\b|fashion|clash|tapis rouge|influenc/i,
  },
  {
    slug: "international",
    label: "International",
    color: "#38bdf8",
    description: "L'actualité africaine et mondiale vue depuis Conakry.",
    keywords: /internation|afrique|monde|diaspora|france|sénégal|senegal|mali|côte d'ivoire|usa|onu|cedeao/i,
  },
  {
    slug: "sante",
    label: "Santé",
    color: "#f87171",
    description: "Santé publique, prévention, bien-être et médecine.",
    keywords: /santé|sante|hôpital|hopital|médec|medec|maladie|vaccin|bien-être|paludisme/i,
  },
  {
    slug: "education",
    label: "Éducation",
    color: "#facc15",
    description: "École, université, examens et formation.",
    keywords: /éducation|education|école|ecole|universit|étudiant|etudiant|examen|bac\b|bepc|formation/i,
  },
  {
    slug: "technologie",
    label: "Technologie",
    color: "#2dd4bf",
    description: "Numérique, innovation, startups et réseaux sociaux.",
    keywords: /tech|numérique|numerique|digital|internet|startup|innovation|smartphone|ia\b|intelligence artificielle|réseaux sociaux/i,
  },
  {
    slug: "faits-divers",
    label: "Faits divers",
    color: "#94a3b8",
    description: "Faits marquants, justice et sécurité.",
    keywords: /faits? divers|accident|incendie|police|gendarm|justice|procès|proces|arrest|drame|vol\b/i,
  },
];

export const CATEGORY_MAP = new Map(CATEGORIES.map((c) => [c.slug, c]));

export function getCategory(slug: string | null | undefined) {
  return slug ? CATEGORY_MAP.get(slug) ?? null : null;
}

export function categoryLabel(slug: string | null | undefined) {
  return getCategory(slug)?.label ?? "Actualité";
}

/** Classe une vidéo YouTube dans une catégorie à partir de son titre (repli : culture). */
export function classifyTitle(title: string): string {
  for (const category of CATEGORIES) {
    if (category.keywords.test(title)) return category.slug;
  }
  return "culture";
}
