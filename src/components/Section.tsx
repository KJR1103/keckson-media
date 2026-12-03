import type { ReactNode } from "react";
import Link from "next/link";

export function SectionHeader({
  kicker,
  title,
  href,
  linkLabel,
}: {
  kicker: string;
  title: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="sh">
      <div>
        <span>{kicker}</span>
        <h2 className="hd">{title}</h2>
      </div>
      {href && linkLabel && (
        <Link className="more" href={href}>
          {linkLabel}
        </Link>
      )}
    </div>
  );
}

export function Placeholder({ label, style }: { label: string; style?: React.CSSProperties }) {
  return (
    <div className="ph" style={style}>
      <em>{label}</em>
    </div>
  );
}

export function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <div className="empty">
      <h3 className="hd">{title}</h3>
      <p>{text}</p>
    </div>
  );
}

export function Section({
  kicker,
  title,
  href,
  linkLabel,
  children,
  style,
}: {
  kicker: string;
  title: string;
  href?: string;
  linkLabel?: string;
  children: ReactNode;
  style?: React.CSSProperties;
}) {
  return (
    <section className="sec" style={style}>
      <SectionHeader kicker={kicker} title={title} href={href} linkLabel={linkLabel} />
      {children}
    </section>
  );
}
