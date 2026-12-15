import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { getCurrentUser } from "@/lib/server/auth";
import { IMAGE_TYPES, VIDEO_TYPES, blobErrorMessage, blobToken, isDirectUploadAvailable, isStorageAvailable, saveUpload, storageProblem } from "@/lib/server/storage";

const MAX_IMAGE = 10 * 1024 * 1024;
const MAX_VIDEO = 500 * 1024 * 1024;

export async function POST(request: Request): Promise<NextResponse> {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });

  const contentType = request.headers.get("content-type") ?? "";

  // Téléversement direct navigateur → Vercel Blob (photos et vidéos lourdes).
  if (contentType.includes("application/json")) {
    if (!isDirectUploadAvailable()) return NextResponse.json({ error: storageProblem() ?? "Envoi direct indisponible." }, { status: 503 });
    const body = (await request.json()) as HandleUploadBody;
    try {
      const result = await handleUpload({
        body,
        request,
        token: blobToken(),
        onBeforeGenerateToken: async () => ({
          allowedContentTypes: [...IMAGE_TYPES, ...VIDEO_TYPES],
          maximumSizeInBytes: MAX_VIDEO,
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({ userId: user.id }),
        }),
      });
      return NextResponse.json(result);
    } catch (error) {
      return NextResponse.json({ error: blobErrorMessage(error) }, { status: 400 });
    }
  }

  // Envoi via le serveur : stockage Blob sans jeton direct, ou dossier /public/uploads en développement.
  if (!isStorageAvailable()) {
    return NextResponse.json({ error: storageProblem() }, { status: 503 });
  }
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "Fichier manquant." }, { status: 400 });
  const isImage = IMAGE_TYPES.includes(file.type);
  const isVideo = VIDEO_TYPES.includes(file.type);
  if (!isImage && !isVideo) return NextResponse.json({ error: "Format non pris en charge." }, { status: 400 });
  if (file.size > (isImage ? MAX_IMAGE : MAX_VIDEO)) return NextResponse.json({ error: "Fichier trop lourd." }, { status: 400 });
  try {
    const url = await saveUpload(file, isImage ? "articles/images" : "articles/videos");
    return NextResponse.json({ url });
  } catch (error) {
    return NextResponse.json({ error: blobErrorMessage(error) }, { status: 400 });
  }
}
