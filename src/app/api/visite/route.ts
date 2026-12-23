import { recordView } from "@/lib/server/site-analytics";

/** Reçoit les pages vues envoyées par le site (voir SiteAnalytics). Répond toujours vide. */
export async function POST(request: Request) {
  const done = new Response(null, { status: 204 });
  try {
    // Uniquement depuis les pages du site lui-même.
    const origin = request.headers.get("origin");
    if (!origin || new URL(origin).host !== request.headers.get("host")) return done;
    const text = await request.text();
    if (text.length > 4000) return done;
    const body: unknown = JSON.parse(text);
    if (body && typeof body === "object") await recordView(request.headers, body);
  } catch (error) {
    console.error("[visite]", error instanceof Error ? error.message : error);
  }
  return done;
}
