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
2. Donnez un nom (par ex. `keckson-medias`) → **Create**.
3. Cochez **Production**, **Preview** et **Development** → **Connect**.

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

## Ajouter vos rédacteurs

Espace rédaction → **Équipe** → remplissez nom, e-mail, mot de passe provisoire, rôle **Rédacteur** → **Créer le compte**.
La personne reçoit un e-mail de bienvenue ; communiquez-lui le mot de passe provisoire (par WhatsApp, par exemple).

## Fonctionnement

- **Rédacteur** : écrit (texte, photos, vidéos, vidéo YouTube de la chaîne), enregistre en brouillon, **soumet à validation**. Il ne peut pas publier.
- **Administrateur (vous)** : reçoit un e-mail « Article à valider », relit, **valide et publie** ou **renvoie avec un commentaire**
  (le rédacteur est prévenu par e-mail). Vous gérez aussi les talents, les logos partenaires du pied de page, les messages et l'équipe.
- Les formulaires **Talents**, **Devenir partenaire** et **Contact** s'ouvrent dans une fenêtre, sans quitter la page.
  Ils arrivent dans votre boîte (logo, illustrations, mise en forme) et sont aussi enregistrés dans l'espace rédaction.

## Réglages facultatifs

| Variable | Utilité |
|---|---|
| `AUTH_SECRET` | Clé de sécurité des sessions (une longue chaîne aléatoire). Sans elle, une clé est dérivée automatiquement. |
| `MAIL_TO` | Recevoir les formulaires sur une autre adresse que renekaba1103@gmail.com. |
| `ADMIN_EMAIL` | Utiliser une autre adresse pour le compte administrateur initial. |
| `RESEND_API_KEY` | Envoyer via Resend au lieu de Gmail. |
