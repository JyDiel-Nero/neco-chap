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
