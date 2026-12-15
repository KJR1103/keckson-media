import Link from "next/link";
import { CATEGORIES } from "@/lib/categories";

export default function CategoryNav({ active, counts }: { active?: string; counts?: Record<string, number> }) {
  return (
    <nav className="catNav" aria-label="Rubriques de l'actualité">
      <Link href="/actualites" className="chip" aria-current={!active ? "page" : undefined}>
        Toutes
      </Link>
      {CATEGORIES.map((c) => (
        <Link
          key={c.slug}
          href={`/actualites/${c.slug}`}
          className="chip"
          aria-current={active === c.slug ? "page" : undefined}
          style={{ "--c": c.color } as React.CSSProperties}
        >
          <i aria-hidden="true" />
          {c.label}
          {counts?.[c.slug] ? <small>{counts[c.slug]}</small> : null}
        </Link>
      ))}
    </nav>
  );
}
