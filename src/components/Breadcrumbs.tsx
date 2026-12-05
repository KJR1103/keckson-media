import Link from "next/link";
import { BreadcrumbJsonLd } from "@/components/JsonLd";

type BreadcrumbItem = { name: string; href?: string };

export default function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  return (
    <>
      <nav className="w breadcrumbs" aria-label="Fil d’Ariane">
        <ol>
          {items.map((item, index) => (
            <li key={`${item.name}-${index}`}>
              {item.href ? <Link href={item.href}>{item.name}</Link> : <span aria-current="page">{item.name}</span>}
              {index < items.length - 1 && <span className="breadcrumbSeparator" aria-hidden="true">/</span>}
            </li>
          ))}
        </ol>
      </nav>
      <BreadcrumbJsonLd items={items} />
    </>
  );
}
