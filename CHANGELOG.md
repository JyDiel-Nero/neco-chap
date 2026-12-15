# Journal des versions

## 2026-12-15-1 — PDF et devis
- **PDF des publications** : bouton PDF sur chaque fiche, action et service de l'administration ; « Livret PDF » de toutes les fiches publiées (couverture et sommaire). Mise en page A4 aux couleurs du site, avec QR code vers la page en ligne et les coordonnées.
- **Devis** (nouvelle rubrique de l'administration) : client, objet, lieu, lignes de prestations (quantité, unité, prix), catalogue de prestations, remise, TVA facultative, acompte, conditions, modalités de paiement, statut (brouillon, envoyé, accepté, refusé), duplication, recherche. Numérotation automatique DEV-ANNÉE-001. Montant en lettres (« Arrêté le présent devis à la somme de… »).
- **PDF du devis** aux couleurs du site, avec zones de signature « Bon pour accord ».
- **Paramètres des devis** : identité et coordonnées de l'entreprise (modifiables aussi devis par devis), devise, préfixe, validité, TVA, acompte, textes par défaut, catalogue de prestations et de prix. Privés : jamais publiés sur le site.
- « Créer un devis » depuis une demande reçue (client pré-rempli).
- Correction : l'administration débordait en largeur sur téléphone.

### À faire une fois sur le site en ligne
- Exécuter à nouveau `schema.sql` dans la console D1 : il crée les tables `devis` et `reglages` (la table `demandes` n'est pas modifiée).

## 2026-12-13-1 — première version
- Site public : accueil, 6 services, « Comprendre la pollution » (7 fiches avec sources), Qui sommes-nous, Nos actions, Contact et devis, mentions légales, confidentialité, page 404.
- Charte bleue reprise de la plaquette, logo redessiné en attendant le fichier source, police Plus Jakarta Sans hébergée sur le site.
- Administration dédiée `/admin` : connexion sécurisée, brouillon, aperçu, publication dans GitHub, téléversement d'images, suivi des demandes (D1) avec export CSV, sauvegarde et restauration, liste « À compléter ».
- Pages préparées côté serveur : titres, descriptions, aperçu de partage, données Google « entreprise locale », plan du site.
- Formulaire de devis avec protection anti-robots (champ piège, délai minimal, limite de 5 envois en 10 minutes) et repli vers WhatsApp en cas d'échec.
