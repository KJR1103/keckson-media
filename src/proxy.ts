import { NextResponse, type NextRequest } from "next/server";

// Vérification optimiste : sans cookie de session, l'espace admin renvoie vers la connexion.
// La vérification complète (signature, rôle, compte actif) est faite côté serveur sur chaque page et action.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/admin") && !pathname.startsWith("/admin/connexion")) {
    if (!request.cookies.has("km_session")) {
      return NextResponse.redirect(new URL("/admin/connexion", request.url));
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
