import test from "node:test";
import assert from "node:assert/strict";
import {
  analyzeCompatibility,
  generateInstallScript,
  generateUnifiedAgentsMd,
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
