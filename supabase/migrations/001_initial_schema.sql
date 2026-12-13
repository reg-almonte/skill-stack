-- Enable pgvector from Day 1 for V2 semantic search on skill_artifacts.summary
CREATE EXTENSION IF NOT EXISTS vector;

-- Enums
CREATE TYPE repo_category AS ENUM ('AI_WORKFLOW', 'STANDALONE_TOOL');
CREATE TYPE repo_status AS ENUM ('PENDING', 'PROCESSING', 'ANALYZED', 'FAILED');
CREATE TYPE artifact_type AS ENUM ('SKILL', 'AGENT_PERSONA', 'HOOK', 'RULE_FILE');
CREATE TYPE workflow_layer AS ENUM (
  'MACRO_ORCHESTRATION',
  'HARNESS_HOOKS',
  'BEHAVIORAL_CONSTRAINT',
  'DOMAIN_UTILITY'
);
CREATE TYPE token_footprint AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- Admin allowlist table (seed your ADMIN_USER_ID here after creating the auth user)
CREATE TABLE admin_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE
);

ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM admin_users WHERE user_id = auth.uid()
  );
$$;

-- 1. repositories table
CREATE TABLE repositories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  url text UNIQUE NOT NULL,
  owner text NOT NULL,
  repo_name text NOT NULL,
  category repo_category NOT NULL,
  status repo_status NOT NULL DEFAULT 'PENDING',
  stars integer NOT NULL DEFAULT 0,
  primary_language text,
  last_pushed_at timestamptz,
  summary text,
  install_guide text,
  mermaid_diagram text,
  tags text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_repositories_status_category ON repositories (status, category);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_repositories_updated_at
  BEFORE UPDATE ON repositories
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

-- 2. skill_artifacts table (populated when category = 'AI_WORKFLOW')
CREATE TABLE skill_artifacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  repo_id uuid NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
  name text NOT NULL,
  file_path text NOT NULL,
  artifact_type artifact_type NOT NULL,
  workflow_layer workflow_layer NOT NULL,
  target_harnesses text[] NOT NULL DEFAULT '{}',
  slash_commands text[] NOT NULL DEFAULT '{}',
  hook_events text[] NOT NULL DEFAULT '{}',
  core_directives text[] NOT NULL DEFAULT '{}',
  token_footprint token_footprint NOT NULL DEFAULT 'MEDIUM',
  summary text,
  raw_content text
);

CREATE INDEX idx_skill_artifacts_repo_id ON skill_artifacts (repo_id);

-- Row Level Security
ALTER TABLE repositories ENABLE ROW LEVEL SECURITY;
ALTER TABLE skill_artifacts ENABLE ROW LEVEL SECURITY;

-- Public read-only access restricted to ANALYZED records
CREATE POLICY "Public read analyzed repositories"
  ON repositories FOR SELECT
  USING (status = 'ANALYZED' OR is_admin());

CREATE POLICY "Admin insert repositories"
  ON repositories FOR INSERT
  WITH CHECK (is_admin());

CREATE POLICY "Admin update repositories"
  ON repositories FOR UPDATE
  USING (is_admin())
  WITH CHECK (is_admin());

CREATE POLICY "Admin delete repositories"
  ON repositories FOR DELETE
  USING (is_admin());

CREATE POLICY "Public read analyzed skill_artifacts"
  ON skill_artifacts FOR SELECT
  USING (
    is_admin() OR EXISTS (
      SELECT 1 FROM repositories r
      WHERE r.id = skill_artifacts.repo_id AND r.status = 'ANALYZED'
    )
  );

CREATE POLICY "Admin insert skill_artifacts"
  ON skill_artifacts FOR INSERT
  WITH CHECK (is_admin());

CREATE POLICY "Admin update skill_artifacts"
  ON skill_artifacts FOR UPDATE
  USING (is_admin())
  WITH CHECK (is_admin());

CREATE POLICY "Admin delete skill_artifacts"
  ON skill_artifacts FOR DELETE
  USING (is_admin());
