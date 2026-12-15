-- Base D1 « neco » — demandes reçues par le formulaire de contact et de devis.
-- Exécution : coller ce fichier dans la console D1 du tableau de bord Cloudflare
-- (ou : wrangler d1 execute neco --remote --file=./schema.sql)

CREATE TABLE IF NOT EXISTS demandes (
  id              TEXT PRIMARY KEY,
  nom             TEXT NOT NULL,
  telephone       TEXT NOT NULL,
  email           TEXT NOT NULL DEFAULT '',
  service         TEXT NOT NULL DEFAULT '',
  lieu            TEXT NOT NULL DEFAULT '',
  date_souhaitee  TEXT NOT NULL DEFAULT '',
  message         TEXT NOT NULL DEFAULT '',
  statut          TEXT NOT NULL DEFAULT 'nouveau' CHECK (statut IN ('nouveau','en_cours','traite')),
  note            TEXT NOT NULL DEFAULT '',   -- note interne de suivi
  ip_hash         TEXT NOT NULL DEFAULT '',   -- empreinte anonymisée, sert seulement à limiter les envois répétés
  date            TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_demandes_date ON demandes(date DESC);
CREATE INDEX IF NOT EXISTS idx_demandes_ip ON demandes(ip_hash, date);

-- Devis (version 2026-12-15-1). Réservé à l'administration : jamais publié avec le contenu du site.
CREATE TABLE IF NOT EXISTS devis (
  id          TEXT PRIMARY KEY,
  numero      TEXT NOT NULL UNIQUE,         -- ex. DEV-2026-001, attribué automatiquement
  statut      TEXT NOT NULL DEFAULT 'brouillon' CHECK (statut IN ('brouillon','envoye','accepte','refuse')),
  client      TEXT NOT NULL DEFAULT '',     -- nom du client (pour la liste et la recherche)
  objet       TEXT NOT NULL DEFAULT '',
  total       INTEGER NOT NULL DEFAULT 0,   -- total à payer, en francs CFA
  data        TEXT NOT NULL DEFAULT '{}',   -- le devis complet (JSON)
  demande_id  TEXT NOT NULL DEFAULT '',     -- demande d'origine, le cas échéant
  cree_le     TEXT NOT NULL,
  modifie_le  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_devis_date ON devis(cree_le DESC);

-- Réglages privés de l'administration (identité sur les devis, catalogue de prestations et prix, conditions).
CREATE TABLE IF NOT EXISTS reglages (
  cle     TEXT PRIMARY KEY,
  valeur  TEXT NOT NULL DEFAULT '{}',
  modifie_le TEXT NOT NULL
);
