/** Permissions individuelles de l'espace rédaction. */
export const PERMISSIONS = [
  { key: "articles.publish", label: "Valider et publier les articles", hint: "Publie directement et valide les articles soumis par les rédacteurs." },
  { key: "articles.all", label: "Voir et modifier les articles de toute l'équipe", hint: "Sans cette permission, la personne ne voit que ses propres articles." },
  { key: "team", label: "Gérer l'équipe", hint: "Inviter des membres, changer rôles et permissions, désactiver des comptes." },
  { key: "talents", label: "Gérer les talents", hint: "Candidatures et recommandations, publication sur la page Talents." },
  { key: "partners", label: "Gérer les partenaires", hint: "Logos affichés sur le site et demandes de partenariat." },
  { key: "messages", label: "Lire les messages de contact", hint: "Messages envoyés depuis le formulaire Contact." },
] as const;

export type Permission = (typeof PERMISSIONS)[number]["key"];
export type Role = "admin" | "redacteur";

export const ALL_PERMISSIONS: Permission[] = PERMISSIONS.map((p) => p.key);

export const ROLE_DEFAULTS: Record<Role, Permission[]> = {
  admin: ALL_PERMISSIONS,
  redacteur: [],
};

export function isPermission(value: string): value is Permission {
  return (ALL_PERMISSIONS as string[]).includes(value);
}

/** Permissions effectives : propriétaire = tout ; sinon permissions choisies, ou celles du rôle par défaut. */
export function effectivePermissions(user: { role: Role; permissions: string[] | null; is_owner?: boolean }): Permission[] {
  if (user.is_owner) return ALL_PERMISSIONS;
  if (!user.permissions) return ROLE_DEFAULTS[user.role];
  return user.permissions.filter(isPermission);
}
