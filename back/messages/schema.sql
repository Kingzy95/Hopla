-- Table du service des messages : lui seul y écrit. `courses` appartient au service de courses.
CREATE TABLE IF NOT EXISTS messages (
  id bigserial PRIMARY KEY, course_id uuid NOT NULL REFERENCES courses,
  de text NOT NULL CHECK (de IN ('passager','chauffeur')), texte text NOT NULL, cree_le timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS messages_course ON messages (course_id, id);
