"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";

interface Props {
  /** Texte du bouton qui ouvre le formulaire. */
  label: ReactNode;
  className?: string;
  kicker: string;
  title: string;
  intro?: string;
  /** Page qui contient déjà ce formulaire : on y défile au lieu d'ouvrir une fenêtre. */
  inlinePath?: string;
  inlineAnchor?: string;
  children: ReactNode;
}

/** Ouvre un formulaire dans une fenêtre par-dessus la page : le visiteur reste où il est. */
export default function FormModal({ label, className = "btn", kicker, title, intro, inlinePath, inlineAnchor, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    document.documentElement.classList.toggle("modalOpen", open);
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const onSuccess = (event: Event) => {
      setDone((event as CustomEvent<string>).detail);
      dialog.scrollTop = 0;
    };
    dialog.addEventListener("km:form-success", onSuccess);
    return () => dialog.removeEventListener("km:form-success", onSuccess);
  }, []);

  const close = () => {
    setOpen(false);
    setDone(null);
  };

  if (inlinePath && inlineAnchor && pathname === inlinePath) {
    return (
      <a className={className} href={`#${inlineAnchor}`}>
        {label}
      </a>
    );
  }

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)} aria-haspopup="dialog">
        {label}
      </button>
      <dialog
        ref={ref}
        className="formModal"
        aria-labelledby={`modal-${kicker}`}
        onClose={close}
        onClick={(e) => {
          // Clic sur le fond assombri : fermeture.
          if (e.target === e.currentTarget) close();
        }}
      >
        {open && (
          <div className="modalBody">
            <div className="modalHead">
              <div>
                <span className="kickLine">{kicker}</span>
                <h2 className="hd" id={`modal-${kicker}`}>{title}</h2>
                {intro && !done && <p>{intro}</p>}
              </div>
              <button type="button" className="ic" onClick={close} aria-label="Fermer le formulaire">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
              </button>
            </div>
            {done ? (
              <div className="modalDone" role="status">
                <span className="doneIcon" aria-hidden="true">
                  <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 5 5 9-10" /></svg>
                </span>
                <h3 className="hd">Merci !</h3>
                <p>{done.replace(/^Merci[^!]*!\s*/, "")}</p>
                <button type="button" className="btn" onClick={close}>Continuer la visite</button>
              </div>
            ) : (
              children
            )}
          </div>
        )}
      </dialog>
    </>
  );
}
