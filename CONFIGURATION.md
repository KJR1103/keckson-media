# Mise en service — guide pas à pas

**Votre adresse est déjà configurée dans le site : `renekaba1103@gmail.com`**
- c'est l'identifiant du compte **administrateur** ;
- c'est la boîte qui **reçoit tous les formulaires** (talents, partenaires, contact) ;
- c'est l'adresse qui **envoie** les e-mails du site (via Gmail).

Il vous reste **4 étapes dans Vercel** (environ 10 minutes, depuis un ordinateur de préférence).
Vous n'avez **aucun code à modifier**.

> ⚠️ Ne mettez jamais un mot de passe dans GitHub ni dans ce fichier : uniquement dans Vercel.

---

## Étape 1 — Créer la base de données (articles, comptes, candidatures)

1. Ouvrez https://vercel.com et connectez-vous.
2. Cliquez sur le projet **keckson-media**.
3. En haut, cliquez sur l'onglet **Storage**.
4. Cliquez sur **Create Database**, choisissez **Neon** (Serverless Postgres), puis **Continue**.
5. Choisissez le plan **Free**, région la plus proche (par ex. *Frankfurt* ou *Paris*), puis **Create**.
6. Dans la fenêtre « Connect Project », cochez **Production**, **Preview** et **Development**, puis **Connect**.

✅ C'est tout : les tables se créent automatiquement.

## Étape 2 — Créer le stockage des photos et vidéos

1. Toujours dans **Storage**, cliquez sur **Create Database** (ou *Create*) → **Blob** → **Continue**.
2. Donnez un nom (par ex. `keckson-medias`), choisissez l'accès **Public** (obligatoire : les photos et vidéos
   doivent s'afficher pour les visiteurs ; un stockage « Private » ne peut pas être changé ensuite) → **Create**.
3. Cochez **Production**, **Preview** et **Development** → **Connect**, puis redéployez.
   Le tableau de bord de l'espace rédaction (visible par vous seul) indique ✓ quand le stockage est bien relié,
   ou la raison exacte s'il manque quelque chose.

## Étape 3 — Choisir votre mot de passe administrateur

1. Dans le projet, onglet **Settings** → menu de gauche **Environment Variables**.
2. Remplissez :
   - **Key** : `ADMIN_PASSWORD`
   - **Value** : le mot de passe de votre choix (au moins 8 caractères)
   - Environnements : laissez tout coché
3. Cliquez sur **Save**.

Vous vous connecterez avec **renekaba1103@gmail.com** et ce mot de passe.
Vous pourrez le changer ensuite dans l'espace rédaction (menu **Mon compte**).

## Étape 4 — Autoriser le site à envoyer les e-mails depuis votre Gmail

Google demande un « mot de passe d'application » (différent de votre mot de passe Gmail).

1. Sur votre téléphone ou ordinateur, ouvrez https://myaccount.google.com/security
   avec le compte **renekaba1103@gmail.com**.
2. Activez **Validation en deux étapes** si ce n'est pas déjà fait (Google vous guide).
3. Ouvrez ensuite https://myaccount.google.com/apppasswords
4. Dans « Nom de l'application », tapez `Keckson site`, puis **Créer**.
5. Google affiche un code de **16 lettres** (ex. `abcd efgh ijkl mnop`). Copiez-le.
6. Retournez dans Vercel → **Settings** → **Environment Variables** et ajoutez :
   - **Key** : `SMTP_PASS`
   - **Value** : le code de 16 lettres (les espaces ne posent pas problème)
7. **Save**.

## Étape 5 — Redéployer

1. Onglet **Deployments**.
2. Sur la ligne du haut, cliquez sur les **⋯** à droite → **Redeploy** → **Redeploy**.
3. Attendez que le statut passe à **Ready** (1 à 2 minutes).

---

## Vérifier que tout marche

1. Allez sur `https://keckson-media.vercel.app/admin` (ou le lien **Espace rédaction** en bas du site).
2. Connectez-vous avec **renekaba1103@gmail.com** + votre mot de passe.
3. Le **Tableau de bord** affiche « État de la configuration » : tout doit être en vert ✓.
4. Remplissez le formulaire « Devenir partenaire » en bas du site : vous devez recevoir l'e-mail dans votre Gmail
   (pensez à regarder dans **Promotions** ou **Spam** la première fois, et marquez-le « Non spam »).

## Ajouter un administrateur ou un rédacteur (avec son e-mail seulement)

Espace rédaction → **Équipe** → **Inviter un membre** : nom, e-mail, **rôle**, puis les **permissions** (cochées
automatiquement selon le rôle, modifiables case par case) → **Envoyer l'invitation**.

1. La personne reçoit un e-mail « Votre invitation à l'espace rédaction » avec un bouton **Activer mon compte**.
2. Elle choisit **elle-même** son mot de passe (8 caractères minimum, lettres et chiffres). Vous ne le connaissez jamais.
3. Elle est connectée directement à son tableau de bord privé.

Le lien est personnel, valable **7 jours** et utilisable **une seule fois**. S'il expire : bouton **Renvoyer l'invitation**.
Si l'envoi d'e-mails n'est pas encore configuré, le lien s'affiche à l'écran : envoyez-le par WhatsApp ou SMS.

### Rôles et permissions individuelles

| Permission | Administrateur (défaut) | Rédacteur (défaut) |
|---|---|---|
| Écrire ses articles et les soumettre à validation | ✓ | ✓ |
| Valider et publier les articles | ✓ | — |
| Voir et modifier les articles de toute l'équipe | ✓ | — |
| Gérer l'équipe (inviter, rôles, permissions, désactiver) | ✓ | — |
| Gérer les talents | ✓ | — |
| Gérer les partenaires | ✓ | — |
| Lire les messages de contact | ✓ | — |

Chaque case se change par personne dans **Équipe → Permissions**. Exemple : un rédacteur qui gère aussi les talents.
Le menu de chacun n'affiche que ce qu'il a le droit de voir ; une adresse tapée à la main est refusée côté serveur.

- **Propriétaire** (vous, `renekaba1103@gmail.com`) : toutes les permissions, toujours. Aucun autre administrateur ne
  peut modifier, rétrograder ni désactiver votre compte.
- Personne ne peut modifier son propre rôle, ses permissions, ni désactiver son propre compte.
- **Désactiver** un compte le déconnecte immédiatement, sur tous ses appareils.

### Connexion sécurisée

- Mots de passe chiffrés (scrypt), jamais visibles ni envoyés par e-mail.
- **Mot de passe oublié ?** sur la page de connexion : lien par e-mail valable 2 heures, usage unique.
- Changer son mot de passe (ou le réinitialiser) déconnecte les autres appareils. **Mon compte** propose aussi
  « Me déconnecter de tous les appareils ».
- Limite de tentatives de connexion par adresse IP.

## Partenaires affichés sur le site

Le site n'affiche **que** les partenaires ajoutés à la main dans **Espace rédaction → Partenaires** (nom, logo, site web).
Aucun logo d'exemple ni emplacement « votre logo ici » : tant qu'aucun partenaire n'est ajouté, seule la ligne
« Vous souhaitez travailler avec nous ? » et le formulaire sont visibles. Un partenaire peut être masqué ou supprimé à tout moment.

## Fonctionnement

- **Rédacteur** : écrit (texte, photos, vidéos, vidéo YouTube de la chaîne), enregistre en brouillon, **soumet à validation**. Il ne peut pas publier.
- **Modifier un article déjà publié** : le rédacteur ouvre son article, fait ses changements et clique sur
  **Soumettre la modification**. La version en ligne reste visible ; l'administrateur reçoit un e-mail
  « Modification à valider », voit les champs changés et clique sur **Appliquer la modification** ou **Renvoyer pour
  corrections**. Une personne autorisée à publier peut aussi modifier directement (« Mettre à jour en ligne »).
- **Photos** : la **photo principale** (en haut de l'article, format 16:9 conseillé) et des **photos dans le texte**,
  placées où l'on veut (« Après le paragraphe 1 », « Après le paragraphe 2 »…), seules ou **côte à côte en galerie**.
  Chaque photo passe par une fenêtre de **recadrage** : format (original, 16:9, 4:3, carré, portrait), zoom,
  rotation, redressement et légende. Le panneau « Photos dans l'article » permet ensuite de **recadrer**, **déplacer**
  ou **retirer** chaque photo.
- **Rédiger (éditeur visuel)** : l'article s'écrit bloc par bloc. Le bouton **＋** entre deux paragraphes insère à
  cet endroit une **photo** (ou plusieurs), un **intertitre**, une **citation** ou une **vidéo** ; on continue ensuite
  d'écrire juste en dessous. Chaque bloc peut être monté (↑), descendu (↓) ou supprimé (✕). L'onglet **Texte brut**
  reste disponible.
- **Accueil** : les derniers articles défilent dans un **carrousel** (flèches, miniatures, glissement au doigt,
  défilement automatique) avec leur résumé : on parcourt l'actualité sans ouvrir chaque article.
- **Réglages avancés (administrateurs)** : dans l'éditeur, panneau « Réglages avancés » pour changer l'**auteur affiché**,
  la **date de publication** et l'**adresse (URL)** de l'article. Une ancienne adresse redirige automatiquement vers la nouvelle.

## Statistiques et copropriétaire

- **Statistiques** (menu de l'espace rédaction, visible par le propriétaire et les copropriétaires) : visiteurs, pages
  vues, personnes en ligne, évolution, pages, sources, pays, appareils… **Aucun réglage nécessaire** : le site compte
  ses visites lui-même. Détails et option Vercel : [ANALYTICS_SETUP.md](ANALYTICS_SETUP.md).
- **Accès propriétaire** : dans **Équipe**, le propriétaire principal clique sur **★ Donner l'accès propriétaire** sur la
  fiche d'un administrateur. Il reçoit le badge **Propriétaire**, voit les statistiques et l'état de la configuration,
  a toutes les permissions et reçoit aussi les e-mails des formulaires. Seul le propriétaire principal peut le retirer.
- **Discrétion du propriétaire principal** : son compte n'apparaît pas aux autres membres (page Équipe, « Invité par »,
  listes d'auteurs) ; ses actions et ses articles sont signés « L'équipe Keckson Media » / « Rédaction Keckson Media ».

## Inviter quelqu'un par WhatsApp

Dans **Équipe → Inviter un membre** : nom, e-mail, et **numéro WhatsApp** (facultatif). Après **Envoyer l'invitation**,
le bouton vert **Envoyer le lien par WhatsApp** ouvre WhatsApp avec un message prêt (lien + explications) : il suffit
d'appuyer sur Envoyer. La personne clique sur le lien, choisit son mot de passe et se retrouve connectée.
Les numéros guinéens (9 chiffres commençant par 6) reçoivent automatiquement l'indicatif +224 ; pour un autre pays,
tapez l'indicatif (ex. +33…). Le lien est valable 7 jours et ne sert qu'une fois ; « Renvoyer l'invitation » en crée un nouveau.

## Nom de domaine www.kecksonmedia.com (Cloudflare + Vercel)

1. **Acheter** le domaine sur Cloudflare (Domain Registration → Register Domains), paiement par carte ou PayPal.
2. **Vercel → Settings → Domains** : ajouter `www.kecksonmedia.com` puis `kecksonmedia.com` (redirection vers www).
3. **Cloudflare → DNS → Records** : recopier exactement les enregistrements affichés par Vercel
   (A pour `@`, CNAME pour `www`), avec le **nuage gris « DNS only »**.
4. **Vercel → Settings → Environment Variables** : `NEXT_PUBLIC_SITE_URL` = `https://www.kecksonmedia.com`,
   puis **Redeploy** (liens des e-mails, WhatsApp, partage et référencement utilisent cette adresse).

## Une invitation (ou un e-mail) n'arrive pas ?

Dans **Équipe**, cliquez sur **✉ M'envoyer un e-mail de test** : le site essaie d'envoyer un e-mail et affiche la
**raison exacte** en cas d'échec. Lors d'une invitation, le **lien d'activation** s'affiche toujours avec les boutons
**Copier** et **WhatsApp** : on peut l'envoyer soi-même si l'e-mail tarde.

Causes les plus fréquentes :
- **« Resend est en mode test »** : une clé `RESEND_API_KEY` sans domaine vérifié n'envoie qu'à l'adresse du compte
  Resend (les formulaires vous arrivent, mais pas les invitations). Solution la plus simple : **supprimez
  `RESEND_API_KEY`** dans Vercel pour utiliser Gmail (Étape 4), ou vérifiez un domaine sur resend.com/domains et ajoutez
  `MAIL_FROM`. Si Gmail est configuré en plus de Resend, le site bascule désormais automatiquement sur Gmail.
- **« Gmail refuse la connexion »** : `SMTP_PASS` doit être le **mot de passe d'application** de 16 lettres (Étape 4),
  pas le mot de passe Gmail, et `SMTP_USER` l'adresse Gmail qui l'a créé.
- **Rien d'affiché comme erreur** : l'e-mail est parti ; il est probablement dans les **spams / courrier indésirable**
  ou l'onglet **Promotions** de Gmail.

Après toute modification d'une variable dans Vercel : **Deployments → ⋯ → Redeploy**.

## Problème de connexion ?

La page de connexion indique la cause exacte :
- **« pas encore activé »** : la personne n'a jamais choisi son mot de passe. Un nouveau lien d'activation lui est
  envoyé automatiquement ; elle clique dessus (pensez aux spams) et choisit son mot de passe.
- **« désactivé »** : réactivez le compte dans **Équipe**.
- **« E-mail ou mot de passe incorrect »** : vérifier le verrouillage majuscules (une alerte s'affiche), le bouton
  **Afficher** pour relire le mot de passe, ou un ancien mot de passe enregistré par le navigateur du PC.
  Sinon : **Mot de passe oublié ?**
- Si la page était ouverte avant une mise à jour du site, elle se recharge toute seule : il suffit de réessayer.
- **Administrateur (vous)** et toute personne ayant la permission « Valider et publier » : reçoit un e-mail « Article à valider », relit, **valide et publie** ou **renvoie avec un commentaire**
  (le rédacteur est prévenu par e-mail). Vous gérez aussi les talents, les logos partenaires du pied de page, les messages et l'équipe.
- Les formulaires **Talents**, **Devenir partenaire** et **Contact** s'ouvrent dans une fenêtre, sans quitter la page.
  Ils arrivent dans votre boîte (logo, illustrations, mise en forme) et sont aussi enregistrés dans l'espace rédaction.

## Réglages facultatifs

| Variable | Utilité |
|---|---|
| `VERCEL_API_TOKEN` | Facultatif : jeton de lecture des statistiques Vercel (voir ANALYTICS_SETUP.md). |
| `NEXT_PUBLIC_SITE_URL` | Adresse publique du site, ex. `https://www.kecksonmedia.com` (liens des e-mails et de WhatsApp). |
| `AUTH_SECRET` | Clé de sécurité des sessions (une longue chaîne aléatoire). Sans elle, une clé est dérivée automatiquement. |
| `MAIL_TO` | Recevoir les formulaires sur une autre adresse que renekaba1103@gmail.com. |
| `ADMIN_EMAIL` | Utiliser une autre adresse pour le compte administrateur initial. |
| `RESEND_API_KEY` | Envoyer via Resend au lieu de Gmail (nécessite un domaine vérifié pour écrire à d'autres adresses que la vôtre). |
| `MAIL_FROM` | Expéditeur des e-mails avec Resend, ex. `Keckson Media <contact@votre-domaine>`. |

---

## Pour le développeur

Stack : Next.js 16 (App Router, Server Actions, `proxy.ts`), Postgres (`postgres`), Vercel Blob, Nodemailer/Resend.

| Élément | Emplacement |
|---|---|
| Adresse du propriétaire (défauts admin/e-mails) | `src/lib/server/settings.ts` |
| Schéma SQL (créé au premier accès, idempotent) | `src/lib/server/db.ts` |
| Sessions (cookie HMAC signé + `session_version`), invitations, liens à usage unique | `src/lib/server/auth.ts` |
| Liste des permissions et valeurs par défaut des rôles | `src/lib/permissions.ts` |
| Pages publiques d'activation et de mot de passe oublié | `src/app/admin/activer`, `src/app/admin/mot-de-passe-oublie` |
| Actions admin (articles, validation, équipe, partenaires) | `src/app/admin/actions.ts` |
| Formulaires publics (talents, partenaires, contact) | `src/app/actions/forms.ts` |
| Gabarit e-mail HTML | `src/lib/server/email-template.ts` |
| Images intégrées aux e-mails (régénérer : `npm run email-assets`) | `scripts/build-email-assets.mjs` |
| Rubriques et classement automatique des vidéos | `src/lib/categories.ts` |
| Format d'écriture des articles | `src/lib/content.ts` |

En local : `cp .env.example .env.local`, renseigner `DATABASE_URL` (Postgres local ou Neon) et `ADMIN_PASSWORD`,
puis `npm run dev`. Sans Blob, les fichiers sont écrits dans `public/uploads/` (dev uniquement ;
`LOCAL_UPLOADS=1` pour l'autoriser avec `next start`). Sans `SMTP_PASS`/`RESEND_API_KEY`, les e-mails sont
ignorés (avertissement dans la console) mais les demandes restent enregistrées en base.

Sécurité : chaque page et action admin revérifie la session et la permission en base (`requireUser(permission)`) ;
les jetons d'invitation/réinitialisation ne sont stockés que sous forme de hash SHA-256 (table `user_tokens`) ; `proxy.ts` ne fait
qu'une redirection optimiste. Formulaires publics : pot de miel, délai minimal de remplissage, limite de 5 envois
par 10 minutes et par IP (mémoire de l'instance).
