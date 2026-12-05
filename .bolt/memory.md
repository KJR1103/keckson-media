# Project memory

## Product intent & audience

- Transformation d'une maquette HTML/CSS Keckson Media (dans le dépôt) en site réel : Next.js + TypeScript + Sanity + YouTube, sans jamais réinterpréter la direction artistique — la maquette est la référence absolue en cas de doute.
- Média web animé et vivant (actualités, Rencontre, Hit 10, Talents, Podcasts, Agenda, directs, espace partenaire, footer). Audience visée non précisée ; éditeurs Sanity non techniques prévus.

## Brand personality & voice

- Identité « KECKSON » forte : mot en contour turquoise dans le hero, logo en tuile blanche arrondie.
- Ton dynamique type média : bandeau « DERNIÈRE MINUTE » défilant, numéros du Hit 10 stylisés (1 turquoise, autres en contour).
- Studio Sanity en français ; contenu du site en français.

## Visual design & UX direction

- Thème sombre uniquement. Palette : fond #07111D, surfaces #101E30, texte #F4F7FA, gris #A7B4C5, bleu #102D9B, turquoise #18BDA5, lignes #1d3049.
- Polices : Anton (titres, majuscules) et DM Sans (textes), tailles/espacements identiques à la maquette, desktop et mobile.
- CSS de la maquette repris tel quel dans un fichier global (pas de bibliothèque de composants qui change le look).
- Éléments signature : grille d'actualités asymétrique, cercles de diffusion autour de la lecture, cartes YouTube 16:9 et Shorts 9:16 (object-fit: cover), sections Rencontre/Talents/Podcasts/directs, espace partenaire discret.
- Hero : /public/hero.mp4 plein écran (autoPlay muted loop playsInline), poster hero-keckson.jpg, dégradé sombre pour lisibilité, poster seul si prefers-reduced-motion ou économie de données.
- Menu mobile fonctionnel requis ; accessibilité de base ; animations (framer-motion) respectant prefers-reduced-motion et allégées sur mobile.

## Decisions, constraints & rationale

- Balises de maquette (`<x-dc>`, `<sc-if>`, `{{ }}`, /_blob/) à remplacer par composants React et chemins locaux.
- Assets servis copiés dans /public (logo-keckson.jpg, hero-keckson.jpg, hero.mp4) depuis le dossier assets du dépôt, originaux conservés ; assets/references interdits d'affichage.
- YouTube : couche d'intégration avec API YouTube Data v3 (clé `YOUTUBE_API_KEY` optionnelle, nécessaire pour les directs) + repli automatique sur flux RSS serveur (channel_id=UCXbvOQgJQheEhSx8MHnfSsA) si l'API est indisponible ; cache serveur 10 min ; pas d'iframe ; liens externes « Regarder sur YouTube » en nouveaux onglets ; Shorts → /shorts/ID ; LIVE → https://www.youtube.com/@keckson_media/live ; miniatures maxresdefault avec repli hqdefault ; message élégant si flux indisponible.
- Sélection éditoriale : couche intermédiaire pour la vidéo à la une, les épisodes Rencontre et le Hit 10, pilotable plus tard via Sanity (playlists `YT_PLAYLIST_RENCONTRE` / `YT_PLAYLIST_HIT10` optionnelles), filtrage par titre « Rencontre » / « Hit 10 » en attendant.
- Détection des directs : bandeau rouge « EN DIRECT » en haut de l'accueil si direct en cours, carte direct dans Podcasts et directs, annonce des directs programmés, message discret sinon.
- Nouvelle page « Toutes les vidéos » avec bouton « Voir toutes les vidéos ».
- Sanity : next-sync, Studio dans /studio, types article, podcast, talent, classement, événement, publicité, candidatureTalent ; revalidation 60 s ; formulaire talents via route API sécurisée (jeton env, anti-spam, validation) ; profils admin + éditeur ; états vides soignés, pas de faux contenu en production.
- Phases séquentielles avec arrêt après chaque (« Continue » pour avancer), build + corrections + résumé 3 lignes en fin de phase ; aucune modification manuelle de fichiers demandée à l'utilisateur.
- Qualité : SEO complet (métadonnées, OG, sitemap, robots, données structurées article), .env.example fourni, Lighthouse mobile > 90.
- Avancement : Phase 1 terminée (structure Next.js, CSS global, composants, 13 pages, hero vidéo, menu mobile) ; intégration YouTube terminée : 17 pages, build sans erreur ; accueil / Actualités / Rencontre / Hit 10 / Podcasts alimentés par les vidéos réelles de la chaîne (23 publications).

## Open questions & assumptions

- YOUTUBE_API_KEY non configurée : détection des directs à valider en conditions réelles une fois la clé ajoutée.
- YT_PLAYLIST_RENCONTRE / YT_PLAYLIST_HIT10 : existence non confirmée, filtrage par titre en repli.
- Deux noms dans le hero vidéo (maquette) : le plus adapté retenu, choix exact non tracé ici.
- Pages absentes de la maquette (Agenda, Recherche, À propos, Contact, Publicité, Mentions légales, Confidentialité) : reconstruites avec ses composants exacts, sans maquette dédiée.
- Étapes manuelles de fin de projet encore à fournir (projet Sanity, rôles, jeton, variables d'environnement, domaine).