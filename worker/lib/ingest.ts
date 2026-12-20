import type {
  ArtifactType,
  RepoCategory,
  TokenFootprint,
  WorkflowLayer,
} from "../../src/lib/types.js";

const VALID_ARTIFACT_TYPES = new Set<ArtifactType>([
  "SKILL",
  "AGENT_PERSONA",
  "HOOK",
  "RULE_FILE",
]);
const VALID_WORKFLOW_LAYERS = new Set<WorkflowLayer>([
  "MACRO_ORCHESTRATION",
  "HARNESS_HOOKS",
  "BEHAVIORAL_CONSTRAINT",
  "DOMAIN_UTILITY",
]);
const VALID_FOOTPRINTS = new Set<TokenFootprint>(["LOW", "MEDIUM", "HIGH"]);

const DOC_RE = /(^|\/)(README|INSTALL)(\.md)?$/i;
const WORKFLOW_FILE_RE =
  /(^|\/)(SKILL\.md|AGENTS\.md|CLAUDE\.md|GEMINI\.md|\.cursorrules|hooks\.json|plugin\.json)$|^(skills|hooks|commands|\.agents|\.claude-plugin)\//i;

// shortcut: capped at 25 files to stay within CLI context budget; raise or paginate for huge monorepos.
const MAX_FILES = 25;

export function selectRelevantPaths(treePaths: string[], category: RepoCategory): string[] {
  const docs = treePaths.filter((p) => DOC_RE.test(p));
  if (category === "STANDALONE_TOOL") {
    return docs.slice(0, MAX_FILES);
  }
  const workflowFiles = treePaths.filter((p) => WORKFLOW_FILE_RE.test(p) && !DOC_RE.test(p));
  return [...docs, ...workflowFiles].slice(0, MAX_FILES);
}

export interface ExtractionArtifactInput {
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

export interface ExtractionResult {
  summary: string;
  install_guide: string;
  tags: string[];
  mermaid_diagram: string;
  skill_artifacts: ExtractionArtifactInput[];
}

export function buildExtractionPrompt(params: {
  owner: string;
  repoName: string;
  category: RepoCategory;
  treePaths: string[];
  files: Map<string, string>;
}): string {
  const fileSections = Array.from(params.files.entries())
    .map(([path, content]) => `### FILE: ${path}\n\`\`\`\n${content.slice(0, 6000)}\n\`\`\``)
    .join("\n\n");

  const artifactSchema =
    params.category === "AI_WORKFLOW"
      ? `"skill_artifacts": [
    {
      "name": "string",
      "file_path": "exact relative path from FILE sections",
      "artifact_type": "SKILL | AGENT_PERSONA | HOOK | RULE_FILE",
      "workflow_layer": "MACRO_ORCHESTRATION | HARNESS_HOOKS | BEHAVIORAL_CONSTRAINT | DOMAIN_UTILITY",
      "target_harnesses": ["Claude Code", "Gemini CLI", "Cursor"],
      "slash_commands": ["/command"],
      "hook_events": ["PreToolUse"],
      "core_directives": ["minimal-loc"],
      "token_footprint": "LOW | MEDIUM | HIGH",
      "summary": "1-2 sentence explanation"
    }
  ]`
      : `"skill_artifacts": []`;

  return `Analyze GitHub repository ${params.owner}/${params.repoName} (category: ${params.category}).
Return ONLY valid JSON matching this schema (no markdown commentary outside JSON):
{
  "summary": "concise 2-3 sentence overview",
  "install_guide": "markdown snippet of primary install commands",
  "tags": ["tag1", "tag2"],
  "mermaid_diagram": "valid Mermaid flowchart TD diagram of the architecture",
  ${artifactSchema}
}

Repository file tree (sample):
${params.treePaths.slice(0, 120).join("\n")}

Relevant files:
${fileSections}`;
}

function extractJsonBlock(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    return trimmed;
  }
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start !== -1 && end > start) {
    return raw.slice(start, end + 1);
  }
  return trimmed;
}

function asStringArray(val: unknown): string[] {
  return Array.isArray(val) ? val.filter((v): v is string => typeof v === "string") : [];
}

export function parseExtractionOutput(
  rawOutput: string,
  downloadedFiles: Map<string, string>,
  category: RepoCategory
): ExtractionResult {
  const parsed = JSON.parse(extractJsonBlock(rawOutput)) as Record<string, unknown>;
  if (typeof parsed.summary !== "string" || !parsed.summary.trim()) {
    throw new Error("Extraction JSON missing non-empty 'summary'");
  }

  const rawArtifacts =
    category === "AI_WORKFLOW" && Array.isArray(parsed.skill_artifacts)
      ? parsed.skill_artifacts
      : [];

  const skill_artifacts: ExtractionArtifactInput[] = rawArtifacts
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item) => {
      const filePath = typeof item.file_path === "string" ? item.file_path : "";
      const artifactType = VALID_ARTIFACT_TYPES.has(item.artifact_type as ArtifactType)
        ? (item.artifact_type as ArtifactType)
        : "SKILL";
      const workflowLayer = VALID_WORKFLOW_LAYERS.has(item.workflow_layer as WorkflowLayer)
        ? (item.workflow_layer as WorkflowLayer)
        : "DOMAIN_UTILITY";
      const footprint = VALID_FOOTPRINTS.has(item.token_footprint as TokenFootprint)
        ? (item.token_footprint as TokenFootprint)
        : "MEDIUM";

      return {
        name: typeof item.name === "string" && item.name ? item.name : filePath || "Unnamed",
        file_path: filePath,
        artifact_type: artifactType,
        workflow_layer: workflowLayer,
        target_harnesses: asStringArray(item.target_harnesses),
        slash_commands: asStringArray(item.slash_commands),
        hook_events: asStringArray(item.hook_events),
        core_directives: asStringArray(item.core_directives),
        token_footprint: footprint,
        summary: typeof item.summary === "string" ? item.summary : null,
        raw_content: downloadedFiles.get(filePath) ?? null,
      };
    })
    .filter((a) => Boolean(a.file_path));

  return {
    summary: parsed.summary.trim(),
    install_guide: typeof parsed.install_guide === "string" ? parsed.install_guide : "",
    tags: asStringArray(parsed.tags),
    mermaid_diagram:
      typeof parsed.mermaid_diagram === "string" && parsed.mermaid_diagram.trim()
        ? parsed.mermaid_diagram.trim()
        : "flowchart TD\n  Repo[Repository]",
    skill_artifacts,
  };
}
