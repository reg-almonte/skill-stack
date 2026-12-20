import test from "node:test";
import assert from "node:assert/strict";
import {
  analyzeCompatibility,
  generateInstallScript,
  generateUnifiedAgentsMd,
  repoToComparable,
} from "../.tmp-test/src/lib/compatibility.js";

test("analyzeCompatibility detects high synergy, collisions, and directive contradictions", () => {
  const report = analyzeCompatibility([
    {
      id: "1",
      label: "BMAD PM",
      sourceRepo: "bmad/BMAD",
      workflowLayer: "MACRO_ORCHESTRATION",
      targetHarnesses: ["Claude Code"],
      slashCommands: ["/plan"],
      hookEvents: ["PreToolUse"],
      coreDirectives: ["verbose-docs"],
    },
    {
      id: "2",
      label: "Ponytail",
      sourceRepo: "dietrichgebert/ponytail",
      workflowLayer: "BEHAVIORAL_CONSTRAINT",
      targetHarnesses: ["Gemini CLI"],
      slashCommands: ["/plan", "/ponytail"],
      hookEvents: ["PreToolUse"],
      coreDirectives: ["minimal-loc"],
    },
  ]);

  assert.equal(report.synergyStatus, "HIGH_SYNERGY");
  assert.deepEqual(report.slashCollisions, ["/plan"]);
  assert.deepEqual(report.hookCollisions, ["PreToolUse"]);
  assert.equal(report.contradictions.length, 1);
  assert.deepEqual(report.contradictions[0].pair, ["verbose-docs", "minimal-loc"]);
});

test("generateUnifiedAgentsMd and generateInstallScript format selected items", () => {
  const items = [
    {
      id: "1",
      label: "Ponytail",
      sourceRepo: "dietrichgebert/ponytail",
      installGuide: "agy plugin install https://github.com/dietrichgebert/ponytail",
      targetHarnesses: [],
      slashCommands: [],
      hookEvents: [],
      coreDirectives: [],
      rawContent: "# Ponytail\nBe lazy.",
    },
  ];
  assert.match(generateUnifiedAgentsMd(items), /## Ponytail \(dietrichgebert\/ponytail\)/);
  assert.match(generateInstallScript(items), /agy plugin install/);
});

test("generateInstallScript strips markdown code fences from installGuide", () => {
  const script = generateInstallScript([
    {
      id: "1",
      label: "Ponytail",
      sourceRepo: "dietrichgebert/ponytail",
      installGuide: "Install with:\n```bash\nagy plugin install https://github.com/dietrichgebert/ponytail\n```",
      targetHarnesses: [],
      slashCommands: [],
      hookEvents: [],
      coreDirectives: [],
    },
  ]);
  assert.doesNotMatch(script, /```/);
  assert.match(script, /agy plugin install/);
});

test("repoToComparable rolls up skill_artifacts metadata for whole-repo comparison", () => {
  const repo = {
    id: "r1",
    url: "https://github.com/dietrichgebert/ponytail",
    owner: "dietrichgebert",
    repo_name: "ponytail",
    category: "AI_WORKFLOW",
    status: "ANALYZED",
    stars: 100,
    primary_language: "Markdown",
    last_pushed_at: null,
    summary: "Lazy senior dev mode",
    install_guide: null,
    mermaid_diagram: null,
    tags: ["yagni"],
    created_at: "",
    updated_at: "",
  };
  const item = repoToComparable(repo, [
    {
      workflow_layer: "BEHAVIORAL_CONSTRAINT",
      target_harnesses: ["Gemini CLI", "Claude Code"],
      slash_commands: ["/ponytail"],
      hook_events: ["PreToolUse"],
      core_directives: ["minimal-loc"],
      token_footprint: "LOW",
    },
  ]);

  assert.deepEqual(item.targetHarnesses, ["Gemini CLI", "Claude Code"]);
  assert.deepEqual(item.slashCommands, ["/ponytail"]);
  assert.deepEqual(item.hookEvents, ["PreToolUse"]);
  assert.deepEqual(item.coreDirectives, ["minimal-loc"]);
  assert.equal(item.tokenFootprint, "LOW");
  assert.equal(item.workflowLayer, "BEHAVIORAL_CONSTRAINT");
});
