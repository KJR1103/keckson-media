import Link from "next/link";
import AdminNav, { type NavItem } from "@/components/admin/AdminNav";
import { logout } from "../actions";
import { requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export default async function EspaceLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const sql = await db();
  const [counts] = await sql<{ pending: number; talents: number; requests: number }[]>`
    SELECT
      (SELECT COUNT(*) FROM articles WHERE status = 'en_attente')::int AS pending,
      (SELECT COUNT(*) FROM talents WHERE status = 'nouveau')::int AS talents,
      (SELECT COUNT(*) FROM partner_requests WHERE status = 'nouveau')::int AS requests
  `;

  const items: NavItem[] = [
    { href: "/admin", label: "Tableau de bord", icon: "◧" },
    { href: "/admin/articles", label: user.role === "admin" ? "Articles" : "Mes articles", icon: "✎", badge: user.role === "admin" ? counts.pending : undefined },
    ...(user.role === "admin"
      ? [
          { href: "/admin/talents", label: "Talents", icon: "★", badge: counts.talents },
          { href: "/admin/partenaires", label: "Partenaires", icon: "◈", badge: counts.requests },
          { href: "/admin/messages", label: "Messages", icon: "✉" },
          { href: "/admin/utilisateurs", label: "Équipe", icon: "☰" },
        ]
      : []),
    { href: "/admin/compte", label: "Mon compte", icon: "⚙" },
  ];

  return (
    <div className="admShell">
      <aside className="admSide">
        <Link href="/" className="brand"><span className="mono" aria-hidden="true" />KECKSON</Link>
        <div className="who">
          <span className="avatar" aria-hidden="true">{user.name.slice(0, 1).toUpperCase()}</span>
          <div>
            <b>{user.name}</b>
            <span className={`role ${user.role}`}>{user.role === "admin" ? "Administrateur" : "Rédacteur"}</span>
          </div>
        </div>
        <Link href="/admin/articles/nouveau" className="btn shine newBtn">+ Nouvel article</Link>
        <AdminNav items={items} />
        <div className="sideFoot">
          <Link href="/" target="_blank">Voir le site ↗</Link>
          <form action={logout}><button type="submit" className="linkBtn">Déconnexion</button></form>
        </div>
      </aside>
      <main className="admMain" id="main-content">{children}</main>
    </div>
  );
}
