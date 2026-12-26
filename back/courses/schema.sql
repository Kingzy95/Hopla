-- Tables du service de courses : lui seul y écrit. `utilisateurs` appartient au service des comptes.
CREATE TABLE IF NOT EXISTS estimations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  passager_id uuid NOT NULL REFERENCES utilisateurs, ville text NOT NULL,
  depart jsonb NOT NULL, arrivee jsonb NOT NULL, metres int NOT NULL, secondes int NOT NULL,
  trace text NOT NULL, prix jsonb NOT NULL, cree_le timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  estimation_id uuid NOT NULL UNIQUE REFERENCES estimations, -- même demande renvoyée = même course
  passager_id uuid NOT NULL REFERENCES utilisateurs, chauffeur_id uuid REFERENCES utilisateurs,
  vehicule text NOT NULL, prix int NOT NULL CHECK (prix > 0), paiement text NOT NULL, repere text NOT NULL DEFAULT '',
  statut text NOT NULL DEFAULT 'recherche' CHECK (statut IN ('recherche','acceptee','arrivee','en_route','terminee','annulee','sans_chauffeur')),
  code text NOT NULL, essai int NOT NULL DEFAULT 1, relance_le timestamptz NOT NULL DEFAULT now(),
  version int NOT NULL DEFAULT 1, note int CHECK (note BETWEEN 1 AND 5), recu text, annulee_par text,
  cree_le timestamptz NOT NULL DEFAULT now(), acceptee_le timestamptz, terminee_le timestamptz,
  CHECK (statut NOT IN ('acceptee','arrivee','en_route','terminee') OR chauffeur_id IS NOT NULL));
-- Dernier rempart : la base refuse deux courses actives pour une même personne.
CREATE UNIQUE INDEX IF NOT EXISTS un_chauffeur_une_course ON courses (chauffeur_id) WHERE statut IN ('acceptee','arrivee','en_route');
CREATE UNIQUE INDEX IF NOT EXISTS un_passager_une_course ON courses (passager_id) WHERE statut IN ('recherche','acceptee','arrivee','en_route');
CREATE INDEX IF NOT EXISTS courses_a_relancer ON courses (relance_le) WHERE statut = 'recherche';
CREATE INDEX IF NOT EXISTS courses_passager ON courses (passager_id, cree_le DESC);
CREATE INDEX IF NOT EXISTS courses_chauffeur ON courses (chauffeur_id, terminee_le DESC);

-- Argent : la commission est fixée à la commande, chaque changement de solde laisse une ligne.
ALTER TABLE courses ADD COLUMN IF NOT EXISTS commission int NOT NULL DEFAULT 0;
ALTER TABLE courses ADD COLUMN IF NOT EXISTS note_passager int CHECK (note_passager BETWEEN 1 AND 5);
CREATE TABLE IF NOT EXISTS mouvements (
  id bigserial PRIMARY KEY, cle text NOT NULL UNIQUE, -- même demande renvoyée = un seul mouvement
  chauffeur_id uuid NOT NULL REFERENCES utilisateurs, genre text NOT NULL,
  montant int NOT NULL CHECK (montant <> 0), detail text NOT NULL DEFAULT '', cree_le timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS mouvements_chauffeur ON mouvements (chauffeur_id, id DESC);
CREATE TABLE IF NOT EXISTS soldes (
  chauffeur_id uuid PRIMARY KEY REFERENCES utilisateurs, solde int NOT NULL DEFAULT 0);
-- Ancienne version : le solde était dans les comptes. On le déplace une fois, en une seule opération.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema=current_schema() AND table_name='utilisateurs' AND column_name='solde') THEN
    INSERT INTO soldes (chauffeur_id, solde) SELECT id, solde FROM utilisateurs WHERE role='chauffeur' ON CONFLICT DO NOTHING;
    ALTER TABLE utilisateurs DROP COLUMN solde;
  END IF;
END $$;
