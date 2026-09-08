# Correctifs Central Network — 08/09/2026

Les mêmes correctifs que World Business Plus ont été appliqués ici. Les deux
sites sont le même code avec une peau différente et **partagent une seule base
de données Supabase** (`site = 'cn'` ici, `'wbp'` là-bas).

---

## 1. Base de données — rien à faire

Le schéma est **partagé** : la migration `fix-all.sql` lancée côté World
Business Plus a donc déjà corrigé Central Network en même temps (tables
`featured_picks`, `new_arrivals`, `ai_config`, `email_campaigns`, colonnes
`products.featured` / `images`, colonne `site`, RLS, bucket `media`…).

**Une seule chose manquait, propre à ce site :** la base ne contenait
**aucune ligne `'cn'`**. Pas de configuration d'assistant, pas de réglages, pas
de liste de clients. L'écran `/admin/ai` affichait donc « la table `ai_config`
n'existe pas encore » alors que la table existait — c'était la *ligne* du site
qui manquait.

→ La ligne `ai_config` de Central Network a été créée (assistant catalogue,
accent `#0E63E6`). **Fait, vérifié.**

`supabase/fix-all.sql` est présent ici aussi, pour référence et pour pouvoir
tout rejouer : il est idempotent, et sa **section 11** contient les lignes
propres à `'cn'`.

### Décision à prendre

La liste « ils nous font confiance » est **vide** pour Central Network
(18 références existent côté World Business Plus). Le bloc SQL qui recopie cette
liste est présent mais **commenté** dans `supabase/fix-all.sql` — c'est un choix
éditorial, je n'ai pas voulu afficher sur Central Network des références qui ne
sont peut-être pas les siennes. Décommentez-le si vous voulez la même liste.

---

## 2. Code — tous les correctifs portés

Tout ce qui figure dans `CORRECTIFS.md` de World Business Plus a été porté :

- **Enregistrement d'un produit** (`upsertTolerant`), suppression, Vitrine et
  Nouveautés qui se dégradent proprement.
- **Catalogue non tronqué** : pagination `selectAll()` partout (PostgREST
  plafonne chaque réponse à 1000 lignes ; il y a 1747 produits).
- **Vitrine** : plafond de 200 supprimé, affichage par tranches, « Tout
  ajouter », plafond `MAX_PICKS` aligné client/serveur.
- **Sécurité** : redirection ouverte de `/api/email/click`, avis modérés,
  limitation de débit, contrôle `ADMIN_EMAILS` dans le filtre `/admin`,
  garde SSRF, en-têtes de sécurité, injection de formule CSV, erreurs Postgres
  brutes remplacées par des messages neutres.
- **Isolation entre les deux sites** : `.eq('site', SITE)` ajouté sur les
  devis, messages, avis, abonnés, clients **et campagnes e-mail** — un admin
  pouvait sinon ouvrir, modifier, supprimer et **envoyer** la campagne de
  l'autre site à sa propre liste d'abonnés.
- **Fiabilité de l'administration** : 7 actions qui répondaient toujours
  « ok » même en cas d'échec, session expirée qui faisait planter la page,
  compteurs et statistiques faussés par la troncature à 1000 lignes.
- **Assistant IA** : le prestataire tiers n'est plus nommé nulle part ; le mode
  s'appelle « Plateforme externe » et vous saisissez vous-même l'adresse et la
  clé.

### Spécifique à Central Network

| Problème | Correction |
|---|---|
| **Tous les e-mails partaient en orange World Business Plus** (`ACCENT` dans `lib/email/template.js`) — y compris l'e-mail de confirmation d'inscription. | Passé au bleu `#0E63E6`. |
| Le visuel de repli des produits sans photo utilisait l'orange WBP. | Bleu. |
| Créer une marque proposait l'orange WBP par défaut, en contradiction avec le serveur qui mettait du bleu. | Bleu des deux côtés. |
| Graphiques du tableau de bord et des statistiques en orange WBP. | Bleu. |
| Défaut `brands.color` en base = orange WBP. | Bleu dans `schema.sql` / `setup.sql`. |
| Une fiche produit dont la catégorie ou la marque n'existe plus **plantait la page** (lecture non protégée de `cat[lang]`, `brand.color`, `brand.short`). | Valeurs de repli partout. |

### Corrigé dans les DEUX projets (bug de conception partagé)

**L'étoile ★ « mis en avant » écrivait dans `products.featured`, une colonne du
catalogue partagé.** Mettre un produit en avant sur Central Network le mettait
donc aussi en avant sur World Business Plus — et l'en retirer le retirait des
deux. La vitrine par site vit dans `featured_picks` : c'est elle qui fait foi
désormais, et `products.featured` n'est plus écrite qu'en dernier recours sur
une base non migrée. La liste `/admin/products` lit également ses étoiles depuis
`featured_picks`, donc elle n'affiche plus celles du voisin.

---

## 3. Reste à faire

1. **`npm run build`** dans ce dossier. Impossible à lancer depuis la session
   (l'environnement Linux est tombé en panne de disque). Les fichiers ont été
   relus ligne par ligne — aucune erreur de syntaxe, aucun identifiant
   indéfini, aucune règle React enfreinte, toutes les clés de traduction
   présentes en fr/en/ar — mais **cela ne remplace pas un vrai build**.
2. **Déployer.**
3. **Variables d'environnement** sur l'hébergeur : `NEXT_PUBLIC_SITE_URL`
   (sinon les liens des e-mails pointent sur `localhost:3000`),
   `NEXT_PUBLIC_SITE_ID=cn`, `ADMIN_EMAILS`, `CRON_SECRET`.
4. **Tester dans `/admin`** : modifier et enregistrer un produit, enregistrer la
   Vitrine, envoyer une image. Ces trois actions échouaient avant.
5. **Décider** pour la liste des clients (section 1 ci-dessus).
