# Mise en service — rédaction, formulaires et e-mails

Tout se fait dans **Vercel → projet keckson-media**. Aucune modification de code n'est nécessaire.

## 1. Base de données (articles, comptes, candidatures)
Storage → **Create Database → Neon (Postgres)** → connecter au projet (Production + Preview).
La variable `DATABASE_URL` est ajoutée automatiquement. Les tables se créent seules.

## 2. Stockage des photos et vidéos
Storage → **Create → Blob** → connecter au projet. `BLOB_READ_WRITE_TOKEN` est ajouté automatiquement.

## 3. Compte administrateur
Settings → Environment Variables :

| Variable | Valeur |
|---|---|
| `ADMIN_EMAIL` | votre adresse e-mail |
| `ADMIN_PASSWORD` | un mot de passe provisoire (à changer ensuite dans « Mon compte ») |
| `ADMIN_NAME` | votre nom |
| `AUTH_SECRET` | une longue chaîne aléatoire (32 caractères ou plus) |

Connexion : `https://<site>/admin` (lien « Espace rédaction » en pied de page).
Depuis **Équipe**, créez ensuite les comptes **rédacteur**.

## 4. E-mails (formulaires → votre boîte)
`MAIL_TO` = l'adresse qui reçoit les formulaires. Puis **une** des deux méthodes :

- **Gmail** : activez la validation en 2 étapes, créez un mot de passe d'application
  (https://myaccount.google.com/apppasswords), puis
  `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_USER=<votre gmail>`, `SMTP_PASS=<16 caractères>`.
- **Resend** : `RESEND_API_KEY=re_...` (et `MAIL_FROM` avec un domaine vérifié chez Resend).

Redéployez après avoir ajouté les variables. Le tableau de bord admin affiche l'état de chaque réglage.

## Fonctionnement
- **Rédacteur** : écrit (texte, photos, vidéos, vidéo YouTube de la chaîne), enregistre en brouillon, **soumet à validation**. Ne peut pas publier.
- **Administrateur** : reçoit un e-mail, relit, **valide et publie** ou **renvoie avec un commentaire** (le rédacteur est prévenu par e-mail). Gère aussi talents, partenaires (logos du pied de page), messages et équipe.
- Formulaires **Talents** (candidature ou recommandation), **Devenir partenaire** et **Contact** : envoyés par e-mail (logo, illustrations, mise en forme) et enregistrés dans l'espace admin.
