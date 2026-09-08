# Central Network — mise à niveau depuis World Business Plus · 08/09/2026

Central Network était une copie figée du code de World Business Plus. Ce dossier
vient d'être **remis au niveau du site WBP**, en gardant intégralement l'identité
de Central Network : palette bleue « Sentinel », polices Hanken Grotesk /
JetBrains Mono, textes, coordonnées, port 3001 et identifiant de site `cn`.

---

## ⚠️ À faire une seule fois — la migration base de données

Les nouvelles fonctions ci-dessous **ne peuvent rien enregistrer** tant que la
migration n'est pas passée sur Supabase.

**Double-cliquez sur `apply-upgrade.bat`.** Il applique d'un coup la vitrine, les
nouveautés, la pop-up newsletter et l'assistant IA — et il crée les lignes propres
à Central Network (`site = 'cn'`), sans toucher à celles de WBP.

> Sans Node : collez dans Supabase → SQL Editor → Run, dans cet ordre :
> `supabase/upgrade.sql`, puis `supabase/new-arrivals.sql`.
> Optionnel : `supabase/keep-alive.sql` (voir plus bas).

La base est **partagée avec World Business Plus**. Toutes les nouvelles tables
portent une colonne `site` : ce que vous choisissez ici n'apparaît que sur
Central Network, et réciproquement. Le catalogue (produits / marques /
catégories) reste commun aux deux sites, comme avant.

---

## Ce que Central Network gagne

### Vitrine et nouveaux arrivages

| Section de l'accueil | Écran d'administration | Table |
|---|---|---|
| Meilleures ventes | **/admin/showcase** — « Vitrine » | `featured_picks` |
| Nouveaux arrivages | **/admin/arrivals** — « Nouveautés » | `new_arrivals` |

Les deux écrans fonctionnent pareil : à gauche le catalogue filtrable par
catégorie, marque et recherche ; à droite votre sélection. On clique pour
ajouter, on glisse (ou ↑ ↓) pour ordonner, on enregistre. Les deux listes sont
indépendantes — un produit peut être à la fois meilleure vente et nouveauté.

Repli : si une liste est vide, la section affiche les produits portant le badge
correspondant (« Best-seller » / « Nouveau »), puis les derniers du catalogue.
Elle n'est donc jamais vide.

Le catalogue accepte maintenant `?sort=new|rating|az|relevance` dans l'URL, et
le bouton « Tout voir » des nouveautés ouvre le catalogue déjà trié.

### Assistant IA — `/admin/ai`

Chat flottant sur le site public, aux couleurs de Central Network. Deux modes :
« assistant catalogue » (réponses construites à partir du catalogue, sans
service externe) ou branchement sur une plateforme externe. Tout se règle depuis
l'admin — l'URL et la clé du widget restent côté serveur, jamais exposées au
navigateur.

### Upload d'images — produits, marques, catégories

Fini le champ « URL image » seul : on dépose le fichier. Galerie multi-images
réordonnable sur la fiche produit, logo de marque et illustration de catégorie
téléversés depuis l'admin (Supabase Storage, `lib/storage.js`).

### Pop-up newsletter

Affichée après un délai réglable, une fois par visiteur et par période (7 jours
par défaut). Textes FR / EN / AR, visuel et délai modifiables en base
(`settings`, clé `popup`).

### Sous-catégories (types de système)

Le catalogue propose un second niveau de filtre — « type de système » — déduit
des produits (`lib/subcategories.js`). Nouveau filtre dans la barre latérale et
dans les puces mobiles.

### Barre de marques dans le catalogue

Une rangée horizontale de marques avec leur vrai logo, au-dessus de la recherche,
qui défile au doigt sur mobile et par flèches sur ordinateur.

### Keep-alive Supabase

`GET /api/cron/keep-alive` incrémente un compteur une fois par jour pour qu'un
projet Supabase gratuit ne soit jamais mis en pause (~7 jours d'inactivité).
Le planning est dans `vercel.json` ; protégez la route avec `CRON_SECRET` dans
les variables d'environnement. Table créée par `supabase/keep-alive.sql` (ou
automatiquement si `DATABASE_URL` est renseignée).

### Interface 2026

`styles/ui-2026.css` (site public) et `styles/admin-2026.css` (back-office) :
boutons à dégradé, cartes, champs, états vides, pop-up et chat repris du travail
WBP — **recolorés dans le bleu signal de Central Network** (`#0E63E6`, accent
cyan `#34C3F5`). La feuille `styles/sentinel.css` reste chargée en dernier :
c'est elle qui impose l'identité du site.

---

## Le logo

Le « W » provisoire hérité de WBP a disparu. Central Network a désormais sa
propre marque : le nœud de réseau (trois points reliés à un hub, le nœud droit
en cyan) déjà utilisé dans l'en-tête et le pied de page, décliné en fichiers :

| Emplacement | Fond | Fichier |
|---|---|---|
| En-tête / pied de page (thème sombre), barre latérale de l'admin, panneau de connexion | sombre | `/logos/cn.png` |
| En-tête / pied de page (thème clair), carte du formulaire de connexion, e-mails | clair | `/logos/cn1.png` |
| Onglet du navigateur / écran d'accueil mobile | — | `icon-32/192/512.png`, `apple-icon.png`, `favicon.svg` |

### Page de connexion `/admin/login`

Panneau de marque à gauche, avec le **balayage radar** animé (faisceau conique,
cercles de portée, ondes, échos qui s'allument au passage du faisceau) — 100 %
CSS, aucune image, aucun script, désactivé si le système demande moins
d'animations (`prefers-reduced-motion`). Repris de WBP et repeint en bleu.

Réglages dans `app/admin/admin.css`, section « panneau de marque » :
`.lg-radar { opacity }` pour l'intensité, la durée `9s` de `lgSweep` pour la
vitesse (à reporter sur `lgPing` et `lgBlip`).

---

## Ce qui n'a pas bougé

- Palette, polices et `styles/sentinel.css` — l'identité visuelle de Central Network.
- `lib/config.js`, `lib/site.js`, `.env.local` — coordonnées, `NEXT_PUBLIC_SITE_ID=cn`.
- Port 3001 (`npm run dev`) et les scripts de démarrage.
- Le catalogue et ses photos.

> **Coordonnées :** téléphone, WhatsApp, fax et adresse sont encore des
> **espaces réservés** dans `lib/config.js` et `.env.local`. À remplacer par les
> vraies valeurs de Central Network (et dans l'admin → *Paramètres* si vous
> utilisez Supabase).

## Mise en ligne

Tout ceci est local. À déployer, puis lancer la migration une seule fois.
Après avoir ajouté ou modifié des variables d'environnement sur Vercel,
relancez un déploiement.
