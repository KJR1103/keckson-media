import ArticleEditor from "@/components/admin/ArticleEditor";
import { can, requireUser } from "@/lib/server/auth";
import { isDirectUploadAvailable, isStorageAvailable, storageProblem } from "@/lib/server/storage";
import { getChannelVideos } from "@/lib/youtube";
import { db } from "@/lib/server/db";

export const metadata = { title: "Nouvel article" };

export default async function NewArticle() {
  const user = await requireUser();
  const videos = (await getChannelVideos()) ?? [];
  const sql = await db();
  const advanced =
    can(user, "articles.publish") && can(user, "articles.all")
      ? {
          authors: await sql<{ id: number; name: string }[]>`SELECT id, CASE WHEN is_owner AND ${!user.isMainOwner} THEN 'Rédaction Keckson Media' ELSE name END AS name FROM users WHERE active ORDER BY name`,
          slug: "",
          authorId: user.id,
          publishedAt: "",
        }
      : undefined;
  return (
    <>
      <header className="admHead">
        <div>
          <span className="kickLine">Rédaction</span>
          <h1 className="hd">Nouvel article</h1>
        </div>
      </header>
      <ArticleEditor
        role={can(user, "articles.publish") ? "admin" : "redacteur"}
        channelVideos={videos.slice(0, 50).map((v) => ({ id: v.id, title: v.title }))}
        blobEnabled={isDirectUploadAvailable()}
        storageHelp={storageProblem()}
        storageAvailable={isStorageAvailable()}
        advanced={advanced}
      />
    </>
  );
}
