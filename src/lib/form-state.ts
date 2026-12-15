export interface FormState {
  ok: boolean;
  message: string;
  errors?: Record<string, string>;
  /** Incrémenté à chaque envoi réussi pour réinitialiser le formulaire. */
  stamp?: number;
}

export const INITIAL_FORM_STATE: FormState = { ok: false, message: "" };

export const PARTNERSHIP_TYPES = [
  "Sponsoring d'émission (Rencontre, Hit 10…)",
  "Publicité sur le site et YouTube",
  "Contenu de marque / reportage",
  "Couverture d'événement",
  "Partenariat média / échange de visibilité",
  "Autre",
];

export const BUDGETS = ["Moins de 5 M GNF", "5 à 20 M GNF", "20 à 50 M GNF", "Plus de 50 M GNF", "À définir ensemble"];

export const DISCIPLINES = ["Musique", "Danse", "Humour", "Comédie / cinéma", "Mode", "Arts visuels", "Sport", "Création de contenu", "Autre"];
