# Statistiques du site

**Aucun réglage n'est nécessaire.** Le site compte lui-même ses pages vues (table `page_views` de la base) : sans cookie,
sans adresse IP enregistrée, robots, aperçus Vercel et espace rédaction exclus. Les visites de plus de 400 jours sont effacées.

**Option** : avec `VERCEL_API_TOKEN` (voir plus bas), la page lit plutôt Vercel Web Analytics, historique Vercel compris.
Si Vercel ne répond pas, la page revient d'elle-même au compteur du site.

La page **Espace rédaction → Statistiques** (`/admin/analytics`) affiche l'audience réelle du site, comme le tableau
de bord Analytics de Vercel : visiteurs, pages vues, pages par visiteur (avec l'évolution par rapport à la période
précédente), courbe d'évolution, pages les plus vues, sources de trafic, pays, appareils, navigateurs, systèmes
d'exploitation et événements personnalisés. Périodes : aujourd'hui, 7 jours, 30 jours, 90 jours, 12 mois.

Aucun chiffre n'est inventé : si une donnée ne peut pas être lue, la page affiche « Non disponible » avec la raison.

## Qui peut la voir ?

Uniquement le **propriétaire** et les **copropriétaires**. Le propriétaire principal donne ou retire l'accès dans
**Équipe → ★ Donner l'accès propriétaire** (réservé aux administrateurs actifs). Un copropriétaire voit les
statistiques et l'état de la configuration et a toutes les permissions, mais ne peut pas modifier le compte du
propriétaire principal ni nommer d'autres copropriétaires.

## Option : lire les chiffres de Vercel

1. **Activer Web Analytics** : vercel.com → projet `keckson-media` → onglet **Analytics** → **Enable**.
   Le site envoie déjà les visites (paquet `@vercel/analytics`, sans cookie). Les pages `/admin` ne sont jamais comptées.
2. **Créer un jeton de lecture** : vercel.com/account/tokens → **Create Token** → nom `statistiques-site`,
   **Scope** : l'équipe qui contient le projet, expiration au choix → **Create** → copier le jeton (il ne s'affiche qu'une fois).
3. **L'ajouter au projet** : projet → **Settings → Environment Variables** → `VERCEL_API_TOKEN` = le jeton,
   environnement **Production** → **Save**.
4. **Redéployer** : **Deployments → ⋯ → Redeploy**.

## Variables

| Variable | Obligatoire | Rôle |
|---|---|---|
| `VERCEL_API_TOKEN` | pour l'option Vercel | Jeton de lecture (reste côté serveur, jamais envoyé au navigateur). |
| `VERCEL_PROJECT_ID` | non | Fourni automatiquement par Vercel ; sinon le nom `keckson-media` est utilisé. |
| `VERCEL_TEAM_ID` | si « projet introuvable » | Vercel → paramètres de l'équipe → General → Team ID. |
| `VERCEL_TEAM_SLUG` | non | Alternative à `VERCEL_TEAM_ID` (nom de l'équipe dans l'URL vercel.com/<nom>). |

## Bon à savoir (option Vercel)

- Données de **production** uniquement, comptées à partir de l'activation de Web Analytics.
- L'historique disponible dépend de la formule Vercel (formule gratuite : historique court). Une période trop longue
  affiche « Période non disponible avec votre formule Vercel ».
- Les chiffres sont mis en cache 5 minutes ; le bouton **↻ Actualiser** force une nouvelle lecture.
- Les **événements personnalisés** nécessitent une formule Vercel payante ; sinon le panneau reste vide.
- Messages d'erreur : jeton invalide (401), jeton sans accès à l'équipe (403), Web Analytics non activé ou projet
  introuvable (404), trop de requêtes (429).
