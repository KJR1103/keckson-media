export default function Ticker({ items }: { items: string[] }) {
  const list = items.length > 0 ? items : ["Bienvenue sur Keckson Media"];
  const doubled = [...list, ...list];
  return (
    <div className="tick">
      <b>DERNIÈRE MINUTE</b>
      <div className="runWrap">
        <div className="run" aria-hidden={false}>
          {doubled.map((item, i) => (
            <span key={`${item}-${i}`} aria-hidden={i >= list.length}>
              {item}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
