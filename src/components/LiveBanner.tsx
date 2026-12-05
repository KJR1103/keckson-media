import { LIVE_URL } from "@/lib/youtube";
import Thumb from "./Thumb";

export default function LiveBanner({
  liveNow,
  upcoming,
}: {
  liveNow: { id: string; title: string }[];
  upcoming: { id: string; title: string }[];
}) {
  if (liveNow.length === 0 && upcoming.length === 0) {
    return (
      <div className="empty" style={{ padding: "24px 20px" }}>
        <p style={{ margin: 0 }}>
          Aucun direct en cours pour le moment. Les directs programmés seront annoncés ici.
        </p>
      </div>
    );
  }

  return (
    <div>
      {liveNow.map((v) => (
        <a
          key={v.id}
          href={LIVE_URL}
          target="_blank"
          rel="noopener noreferrer"
          style={{ display: "block", marginBottom: 16 }}
        >
          <div className="pd" style={{ gridTemplateColumns: "1fr" }}>
            <article>
              <div className="ph" style={{ aspectRatio: "16 / 9", height: "auto" }}>
                <span className="l" style={{ background: "#e0245e", color: "#fff" }}>
                  <i style={{ background: "#fff" }} />
                  EN DIRECT
                </span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`https://i.ytimg.com/vi/${v.id}/maxresdefault.jpg`}
                  alt={v.title}
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`;
                  }}
                />
              </div>
              <h3 className="hd" style={{ fontSize: 26, margin: "16px 0 8px" }}>
                {v.title}
              </h3>
              <span className="more">Regarder le direct</span>
            </article>
          </div>
        </a>
      ))}
      {upcoming.map((v) => (
        <a key={v.id} href={LIVE_URL} target="_blank" rel="noopener noreferrer" style={{ display: "block", marginBottom: 16 }}>
          <div className="meta" style={{ padding: "16px 0" }}>
            <b>Direct programmé</b> · {v.title}
          </div>
        </a>
      ))}
    </div>
  );
}
