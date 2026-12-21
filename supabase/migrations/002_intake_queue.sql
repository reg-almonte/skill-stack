-- Social / Instagram intake queue for extracting GitHub repositories via scheduled agent
CREATE TABLE intake_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  url text UNIQUE NOT NULL,
  shortcode text NOT NULL,
  status repo_status NOT NULL DEFAULT 'PENDING',
  extracted_repos jsonb NOT NULL DEFAULT '[]'::jsonb,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_intake_queue_status ON intake_queue (status, created_at);

CREATE TRIGGER trg_intake_queue_updated_at
  BEFORE UPDATE ON intake_queue
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

ALTER TABLE intake_queue ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin read intake_queue"
  ON intake_queue FOR SELECT
  USING (is_admin());

CREATE POLICY "Admin insert intake_queue"
  ON intake_queue FOR INSERT
  WITH CHECK (is_admin());

CREATE POLICY "Admin update intake_queue"
  ON intake_queue FOR UPDATE
  USING (is_admin())
  WITH CHECK (is_admin());

CREATE POLICY "Admin delete intake_queue"
  ON intake_queue FOR DELETE
  USING (is_admin());
