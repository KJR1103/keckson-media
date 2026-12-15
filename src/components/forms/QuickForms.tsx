import type { ReactNode } from "react";
import FormModal from "./FormModal";
import PartnerForm from "./PartnerForm";
import TalentForm from "./TalentForm";
import ContactForm from "./ContactForm";

export function PartnerModalButton({ label, className }: { label: ReactNode; className?: string }) {
  return (
    <FormModal
      label={label}
      className={className}
      kicker="Partenariat"
      title="Devenir partenaire"
      intro="Votre demande arrive directement à notre équipe, qui vous répond sous 48 h."
      inlinePath="/partenaires"
      inlineAnchor="devenir-partenaire"
    >
      <PartnerForm />
    </FormModal>
  );
}

export function TalentModalButton({ label, className }: { label: ReactNode; className?: string }) {
  return (
    <FormModal
      label={label}
      className={className}
      kicker="Talents"
      title="Soumettre un talent"
      intro="Présentez votre candidature ou recommandez un artiste : la rédaction étudie chaque proposition."
      inlinePath="/talents"
      inlineAnchor="soumettre"
    >
      <TalentForm />
    </FormModal>
  );
}

export function ContactModalButton({ label, className }: { label: ReactNode; className?: string }) {
  return (
    <FormModal label={label} className={className} kicker="Contact" title="Nous écrire" inlinePath="/contact" inlineAnchor="main-content">
      <ContactForm />
    </FormModal>
  );
}
