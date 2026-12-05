import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import { VideoJsonLd } from "@/components/JsonLd";
import { getVideoById, formatDate } from "@/lib/youtube";
import { pageMetadata, videoMetadata } from "@/lib/seo";
import { watchUrl, thumbFallbackUrl } from "@/lib/youtube-media";

export const revalidate = 600;

type VideoPageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: VideoPageProps): Promise<Metadata> {
  const { id } = await params;
  const path = `/videos/${encodeURIComponent(id)}`;
  const video = await getVideoById(id);

  if (!video) {
    return pageMetadata({
      title: "Vidéo introuvable",
      description: "Cette vidéo Keckson Media n’est pas disponible.",
      path,
      index: false,
    });
  }

  return videoMetadata({
    title: video.title,
    description: video.description?.trim() || video.title,
    path,
    image: thumbFallbackUrl(video.id),
    publishedTime: video.published && Number.isFinite(Date.parse(video.published)) ? video.published : undefined,
  });
}

export default async function VideoPage({ params }: VideoPageProps) {
  const { id } = await params;
  const video = await getVideoById(id);
  if (!video) notFound();

  const publishedDate = formatDate(video.published);
  const embedUrl = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.id)}`;

  return (
    <>
      <Header />
      <Breadcrumbs
        items={[
          { name: "Accueil", href: "/" },
          { name: "Toutes les vidéos", href: "/videos" },
          { name: video.title },
        ]}
      />
      <main className="w pg videoDetail" id="main-content">
        <div className="meta">
          <b>Keckson Media</b>{publishedDate ? ` · ${publishedDate}` : ""}
        </div>
        <h1 className="hd pt videoTitle">{video.title}</h1>
        <div className="videoFrame">
          <iframe
            src={embedUrl}
            title={`Vidéo Keckson Media : ${video.title}`}
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </div>
        {video.description?.trim() && <p className="videoDescription">{video.description}</p>}
        <div className="videoDetailActions">
          <a className="btn" href={watchUrl(video.id)} target="_blank" rel="noopener noreferrer">
            Regarder sur YouTube
          </a>
          <a className="more" href="/videos">Retour à toutes les vidéos</a>
        </div>
      </main>
      <VideoJsonLd video={video} />
      <Footer />
    </>
  );
}
