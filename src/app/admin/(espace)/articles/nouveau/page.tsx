import ArticleEditor from "@/components/admin/ArticleEditor";
import { can, requireUser } from "@/lib/server/auth";
import { isDirectUploadAvailable, isStorageAvailable, storageProblem } from "@/lib/server/storage";
import { getChannelVideos } from "@/lib/youtube";

export const metadata = { title: "Nouvel article" };

export default async function NewArticle() {
  const user = await requireUser();
  const videos = (await getChannelVideos()) ?? [];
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
      />
    </>
  );
}
