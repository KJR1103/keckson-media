import { NextResponse, type NextRequest } from "next/server";

// Vérification optimiste : sans cookie de session, l'espace admin renvoie vers la connexion.
// La vérification complète (signature, rôle, compte actif) est faite côté serveur sur chaque page et action.
// Pages accessibles sans être connecté : connexion, activation d'un compte invité, mot de passe oublié.
const PUBLIC_ADMIN_PAGES = ["/admin/connexion", "/admin/activer", "/admin/mot-de-passe-oublie"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isPublic = PUBLIC_ADMIN_PAGES.some((page) => pathname === page || pathname.startsWith(`${page}/`));
  if (pathname.startsWith("/admin") && !isPublic) {
    if (!request.cookies.has("km_session")) {
      return NextResponse.redirect(new URL("/admin/connexion", request.url));
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
