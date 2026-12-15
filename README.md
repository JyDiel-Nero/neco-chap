# Site NECO CHAP TOGO

Site vitrine et d'information de NECO CHAP TOGO (pressing, nettoyage, entretien, sensibilisation à l'hygiène et à l'environnement), avec une **administration dédiée** à l'adresse `/admin`.

- **Site public** : accueil, 6 services (une page chacun), « Comprendre la pollution » (7 fiches sourcées), Qui sommes-nous, Nos actions, Contact et devis, mentions légales, confidentialité.
- **Administration** (`/admin`) : textes, coordonnées, logo, photos, services, fiches, actions, pages légales, référencement, **demandes de devis reçues** (suivi, notes, export CSV), **devis** (éditeur et PDF), sauvegarde. Bouton **Aperçu** avant de publier, bouton **Publier** pour mettre en ligne.
- **PDF** aux couleurs du site : chaque fiche, action ou service, le livret de toutes les fiches, et les devis.
- **Rapide sur téléphone** : aucune bibliothèque lourde, polices hébergées sur le site, page d'accueil légère.
- **Partage soigné** : chaque page a son titre, sa description et son aperçu WhatsApp/Facebook, préparés côté serveur. Plan du site (`/sitemap.xml`) et données Google « entreprise locale » générés automatiquement.

## Architecture

```
Dépôt GitHub                     Cloudflare Pages
├── index.html, assets/   ─────► site public (déployé à chaque modification du dépôt)
├── admin/                ─────► administration /admin
├── functions/            ─────► API et préparation des pages
│   ├── [[path]].js              toutes les pages : titre, aperçu de partage, contenu intégré
│   ├── sitemap.xml.js, robots.txt.js
│   └── api/ login, content, media, demande, demandes, devis, reglages
├── data/content.json     ◄───── contenu publié par l'administration (1 commit par publication)
├── media/                ◄───── images envoyées depuis l'administration
└── schema.sql                   tables D1 : demandes, devis, réglages
```

Le contenu de départ est dans `assets/defaults.js`. Dès la première publication, `data/content.json` prend le relais.

## Mise en ligne (environ 20 minutes, offres gratuites)

### 1. Le dépôt GitHub
Créez un dépôt (privé conseillé), par exemple `neco-chap-togo`, et déposez-y **le contenu** de ce dossier (« Add file » → « Upload files », en gardant les sous-dossiers).

### 2. Cloudflare Pages
- dash.cloudflare.com → **Workers & Pages → Create → Pages → Connect to Git** → choisissez le dépôt.
- Framework : *None*. Build command : *(vide)*. Build output directory : `/`.
- **Save and Deploy**. Le dossier `functions/` est détecté automatiquement.

### 3. La base D1 (demandes de devis)
- **Storage & Databases → D1 → Create database** : nom `neco`.
- Onglet **Console** : collez le contenu de `schema.sql`, puis exécutez.
- Projet Pages → **Settings → Bindings → Add → D1 database** : Variable name `DB`, base `neco`.

### 4. Le jeton GitHub (publication du contenu et des images)
- github.com → **Settings → Developer settings → Fine-grained tokens → Generate new token**.
- Repository access : *Only select repositories* → votre dépôt. Permissions → **Contents : Read and write**.

### 5. Les variables
Projet Pages → **Settings → Variables and Secrets** (type *Secret* pour les trois premières) :

| Variable | Valeur |
|---|---|
| `ADMIN_PASSWORD` | mot de passe de l'administration (long et solide) |
| `AUTH_SECRET` | longue chaîne aléatoire (64 caractères) |
| `GITHUB_TOKEN` | le jeton de l'étape 4 |
| `ADMIN_EMAIL` | e-mail de connexion à l'administration |
| `GITHUB_REPO` | `votre-compte/neco-chap-togo` |
| `GITHUB_BRANCH` | `main` |

Puis **Deployments → Retry deployment** pour prendre en compte la base et les variables.

### 6. C'est en ligne
- Site : `https://neco-chap-togo.pages.dev` (nom de domaine personnalisé possible dans **Custom domains**, par exemple en `.tg` ou `.com` une fois le nom définitif choisi).
- Administration : `https://…/admin` (lien discret « Administration » en bas de page).

## Utiliser l'administration
1. Le **tableau de bord** liste ce qui manque encore (« À compléter »).
2. Modifiez une rubrique : le brouillon est gardé automatiquement sur l'appareil.
3. **Aperçu** : voir le site avec les modifications, avant tout le monde.
4. **Publier** : le site est à jour pour tous en quelques secondes. Chaque publication est un commit GitHub (historique et retour en arrière possibles).
5. **Demandes reçues** : chaque demande du formulaire arrive ici, avec téléphone, lien WhatsApp, statut (nouvelle, en cours, traitée), note interne et export CSV. Le bouton **Créer un devis** ouvre un devis pré-rempli pour ce client.
6. **Devis** : remplissez le client, les prestations et leurs coûts ; les totaux, la remise, la TVA (facultative), l'acompte et le montant en lettres se calculent seuls. **Enregistrer** attribue le numéro (DEV-2026-001…). **PDF** ouvre le devis mis en page. L'onglet **Paramètres des devis** règle l'identité de l'entreprise, les textes par défaut et le catalogue de prestations avec leurs prix. Ces données restent privées (base D1), jamais publiées sur le site.
7. **PDF des publications** : bouton PDF sur chaque fiche, action et service, et « Livret PDF » dans la rubrique Fiches pollution.

### Obtenir le PDF
Le document s'ouvre dans un nouvel onglet puis la fenêtre d'impression apparaît : choisissez **« Enregistrer au format PDF »** comme imprimante (sur Android : Imprimer → Enregistrer au format PDF ; sur iPhone : Partager → Imprimer, puis Partager le PDF). Si rien ne s'ouvre, autorisez les fenêtres pop-up pour le site.

Sans les variables Cloudflare (ou en ouvrant le site ailleurs), l'administration propose un **mode démonstration** : on peut tout essayer et prévisualiser, rien n'est publié.

### Mise en forme des textes longs
`## Titre`, `- liste`, `1. liste`, `**gras**`, `*italique*`, `[texte du lien](https://…)`, `> encadré`.

## Règle de contenu
Aucune coordonnée, aucun chiffre ni témoignage n'a été inventé. Les champs vides sont masqués sur le site. Chaque fiche « pollution » cite ses sources : gardez cette règle pour les nouvelles fiches.

## Versions
Numéro `AAAA-MM-JJ-N` dans `version.json` et dans la balise `<meta name="site-version">` de `index.html`. Suivre les changements dans `CHANGELOG.md`.

## Crédits
Police Plus Jakarta Sans (SIL Open Font License, `assets/fonts/LICENSE-OFL.txt`). Icônes Lucide (ISC) et Simple Icons (CC0). QR codes : qrcode-generator de Kazuhiko Arase (MIT).
