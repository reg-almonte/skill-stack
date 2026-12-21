export type RepoCategory = "AI_WORKFLOW" | "STANDALONE_TOOL";
export type RepoStatus = "PENDING" | "PROCESSING" | "ANALYZED" | "FAILED";
export type ArtifactType = "SKILL" | "AGENT_PERSONA" | "HOOK" | "RULE_FILE";
export type WorkflowLayer =
  | "MACRO_ORCHESTRATION"
  | "HARNESS_HOOKS"
  | "BEHAVIORAL_CONSTRAINT"
  | "DOMAIN_UTILITY";
export type TokenFootprint = "LOW" | "MEDIUM" | "HIGH";

export interface Repository {
  id: string;
  url: string;
  owner: string;
  repo_name: string;
  category: RepoCategory;
  status: RepoStatus;
  stars: number;
  primary_language: string | null;
  last_pushed_at: string | null;
  summary: string | null;
  install_guide: string | null;
  mermaid_diagram: string | null;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface SkillArtifact {
  id: string;
  repo_id: string;
  name: string;
  file_path: string;
  artifact_type: ArtifactType;
  workflow_layer: WorkflowLayer;
  target_harnesses: string[];
  slash_commands: string[];
  hook_events: string[];
  core_directives: string[];
  token_footprint: TokenFootprint;
  summary: string | null;
  raw_content: string | null;
}

export interface IntakeItem {
  id: string;
  url: string;
  shortcode: string;
  status: RepoStatus;
  extracted_repos: Array<{ url: string; category: RepoCategory }>;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}
