"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export interface NavItem {
  href: string;
  label: string;
  icon: string;
  badge?: number;
}

export default function AdminNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav className="admNav" aria-label="Navigation de l'espace rédaction">
      {items.map((item) => {
        const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
        return (
          <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}>
            <span className="ico" aria-hidden="true">{item.icon}</span>
            {item.label}
            {item.badge ? <span className="badge">{item.badge}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}
