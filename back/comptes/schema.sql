-- Tables du service des comptes : lui seul y écrit.
CREATE TABLE IF NOT EXISTS utilisateurs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telephone text NOT NULL, role text NOT NULL CHECK (role IN ('passager','chauffeur')),
  nom text NOT NULL, ville text NOT NULL, vehicule text, modele text, plaque text,
  robot boolean NOT NULL DEFAULT false, cree_le timestamptz NOT NULL DEFAULT now(),
  UNIQUE (telephone, role));
ALTER TABLE utilisateurs ADD COLUMN IF NOT EXISTS prenom text;
ALTER TABLE utilisateurs ADD COLUMN IF NOT EXISTS naissance date;
ALTER TABLE utilisateurs ADD COLUMN IF NOT EXISTS gilet text;
ALTER TABLE utilisateurs ADD COLUMN IF NOT EXISTS statut text NOT NULL DEFAULT 'valide' CHECK (statut IN ('attente','valide','bloque'));
-- Date d'acceptation du dossier complet : elle donne droit au solde offert, versé par le service de courses.
ALTER TABLE utilisateurs ADD COLUMN IF NOT EXISTS valide_le timestamptz;
CREATE TABLE IF NOT EXISTS pieces (
  chauffeur_id uuid NOT NULL REFERENCES utilisateurs, genre text NOT NULL,
  statut text NOT NULL DEFAULT 'manquante' CHECK (statut IN ('manquante','verification','validee','a_refaire')),
  motif text NOT NULL DEFAULT '', maj_le timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (chauffeur_id, genre));
