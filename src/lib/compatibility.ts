import type { ArtifactType, Repository, SkillArtifact, TokenFootprint, WorkflowLayer } from "./types";

export interface ComparableItem {
  id: string;
  label: string;
  sourceRepo: string;
  installGuide?: string | null;
  artifactType?: ArtifactType;
  workflowLayer?: WorkflowLayer;
  targetHarnesses: string[];
  slashCommands: string[];
  hookEvents: string[];
  coreDirectives: string[];
  tokenFootprint?: TokenFootprint;
  rawContent?: string | null;
  summary?: string | null;
}

const CONTRADICTION_PAIRS: Array<[string, string]> = [
  ["verbose-docs", "minimal-loc"],
  ["strict-tdd", "skip-tests"],
  ["monolith", "microservices"],
  ["auto-commit", "manual-review"],
];

function intersect(a: string[], b: string[]): string[] {
  const setB = new Set(b.map((s) => s.toLowerCase()));
  return a.filter((s) => setB.has(s.toLowerCase()));
}

export interface CompatibilityReportData {
  synergyStatus: "HIGH_SYNERGY" | "MODERATE" | "REDUNDANT";
  synergySummary: string;
  slashCollisions: string[];
  hookCollisions: string[];
  contradictions: Array<{ pair: [string, string]; items: [string, string] }>;
  strategy: string;
}

export function analyzeCompatibility(items: ComparableItem[]): CompatibilityReportData {
  const layers = items.map((i) => i.workflowLayer).filter((l): l is WorkflowLayer => Boolean(l));
  const uniqueLayers = new Set(layers);

  let synergyStatus: CompatibilityReportData["synergyStatus"] = "MODERATE";
  let synergySummary = "Mixed workflow layers.";

  if (uniqueLayers.size >= 2 && items.length >= 2) {
    synergyStatus = "HIGH_SYNERGY";
    synergySummary = `Complementary layering across ${Array.from(uniqueLayers).join(" + ")}.`;
  } else if (layers.length >= 2 && uniqueLayers.size === 1) {
    synergyStatus = "REDUNDANT";
    synergySummary = `All items target the same layer (${layers[0]}), which may overlap.`;
  }

  const slashCollisions = new Set<string>();
  const hookCollisions = new Set<string>();
  const contradictions: CompatibilityReportData["contradictions"] = [];

  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i];
      const b = items[j];
      for (const cmd of intersect(a.slashCommands, b.slashCommands)) slashCollisions.add(cmd);
      for (const hk of intersect(a.hookEvents, b.hookEvents)) hookCollisions.add(hk);

      const dirA = new Set(a.coreDirectives.map((d) => d.toLowerCase()));
      const dirB = new Set(b.coreDirectives.map((d) => d.toLowerCase()));
      for (const [left, right] of CONTRADICTION_PAIRS) {
        if ((dirA.has(left) && dirB.has(right)) || (dirA.has(right) && dirB.has(left))) {
          contradictions.push({ pair: [left, right], items: [a.label, b.label] });
        }
      }
    }
  }

  const advice: string[] = [];
  if (synergyStatus === "HIGH_SYNERGY") {
    advice.push("Pair planning/orchestration skills at the top level with hooks/constraints during implementation.");
  } else if (synergyStatus === "REDUNDANT") {
    advice.push("Pick one primary tool per workflow layer to avoid duplicate instructions.");
  }
  if (slashCollisions.size > 0 || hookCollisions.size > 0) {
    advice.push("Namespace or disable colliding slash commands and lifecycle hooks before merging.");
  }
  if (contradictions.length > 0) {
    advice.push("Scope conflicting directives to separate directories or subagents.");
  }
  if (advice.length === 0) {
    advice.push("No collisions or directive conflicts detected; safe to combine in one workspace.");
  }

  return {
    synergyStatus,
    synergySummary,
    slashCollisions: Array.from(slashCollisions),
    hookCollisions: Array.from(hookCollisions),
    contradictions,
    strategy: advice.join(" "),
  };
}

export function repoToComparable(
  repo: Repository,
  artifacts: Array<
    Pick<
      SkillArtifact,
      | "workflow_layer"
      | "target_harnesses"
      | "slash_commands"
      | "hook_events"
      | "core_directives"
      | "token_footprint"
    >
  > = []
): ComparableItem {
  const unique = (vals: string[]) => Array.from(new Set(vals.filter(Boolean)));
  const footprints = artifacts.map((a) => a.token_footprint);
  const tokenFootprint: TokenFootprint | undefined = footprints.includes("HIGH")
    ? "HIGH"
    : footprints.includes("MEDIUM")
      ? "MEDIUM"
      : footprints.includes("LOW")
        ? "LOW"
        : undefined;

  const layers = unique(artifacts.map((a) => a.workflow_layer));
  const directives = unique(artifacts.flatMap((a) => a.core_directives));

  return {
    id: `repo:${repo.id}`,
    label: `${repo.owner}/${repo.repo_name}`,
    sourceRepo: `${repo.owner}/${repo.repo_name}`,
    installGuide: repo.install_guide,
    workflowLayer: layers.length === 1 ? (layers[0] as WorkflowLayer) : undefined,
    targetHarnesses: unique(artifacts.flatMap((a) => a.target_harnesses)),
    slashCommands: unique(artifacts.flatMap((a) => a.slash_commands)),
    hookEvents: unique(artifacts.flatMap((a) => a.hook_events)),
    coreDirectives: directives.length > 0 ? directives : repo.tags,
    tokenFootprint,
    summary: repo.summary,
  };
}

export function artifactToComparable(artifact: SkillArtifact, repoLabel: string): ComparableItem {
  return {
    id: `artifact:${artifact.id}`,
    label: artifact.name,
    sourceRepo: repoLabel,
    artifactType: artifact.artifact_type,
    workflowLayer: artifact.workflow_layer,
    targetHarnesses: artifact.target_harnesses,
    slashCommands: artifact.slash_commands,
    hookEvents: artifact.hook_events,
    coreDirectives: artifact.core_directives,
    tokenFootprint: artifact.token_footprint,
    rawContent: artifact.raw_content,
    summary: artifact.summary,
  };
}

export function generateUnifiedAgentsMd(items: ComparableItem[]): string {
  const sections = items.map((item) => {
    const body = item.rawContent?.trim() || item.summary?.trim() || "No instructions provided.";
    return `## ${item.label} (${item.sourceRepo})\n\n${body}`;
  });
  return `# Unified AGENTS.md\n\n${sections.join("\n\n---\n\n")}\n`;
}

function stripMarkdownFences(guide: string): string {
  const matches = Array.from(guide.matchAll(/```[a-zA-Z0-9_-]*\n([\s\S]*?)```/g));
  if (matches.length > 0) {
    return matches.map((m) => m[1].trim()).filter(Boolean).join("\n");
  }
  return guide.replace(/^```.*$/gm, "").trim();
}

export function generateInstallScript(items: ComparableItem[]): string {
  const lines = ["#!/usr/bin/env bash", "set -euo pipefail", ""];
  const seenRepos = new Set<string>();
  for (const item of items) {
    if (seenRepos.has(item.sourceRepo)) continue;
    seenRepos.add(item.sourceRepo);
    lines.push(`# ${item.sourceRepo}`);
    const cleaned = item.installGuide ? stripMarkdownFences(item.installGuide) : "";
    lines.push(cleaned || `# See https://github.com/${item.sourceRepo}`);
    lines.push("");
  }
  return lines.join("\n");
}
