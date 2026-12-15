const LABELS: Record<string, string> = {
  brouillon: "Brouillon",
  en_attente: "À valider",
  publie: "Publié",
  refuse: "À retravailler",
  modif: "Modif. à valider",
  nouveau: "Nouveau",
  retenu: "Retenu",
  en_cours: "En discussion",
  signe: "Signé",
  archive: "Archivé",
};

export function StatusPill({ status }: { status: string }) {
  return <span className={`pill s-${status === "modif" ? "en_attente" : status}`}>{LABELS[status] ?? status}</span>;
}
