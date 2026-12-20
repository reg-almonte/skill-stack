import test from "node:test";
import assert from "node:assert/strict";
import { parseExtractionOutput, selectRelevantPaths } from "../.tmp-test/worker/lib/ingest.js";

test("selectRelevantPaths keeps only docs for STANDALONE_TOOL", () => {
  const tree = ["README.md", "skills/foo/SKILL.md", "src/index.ts", "INSTALL.md"];
  assert.deepEqual(selectRelevantPaths(tree, "STANDALONE_TOOL"), ["README.md", "INSTALL.md"]);
});

test("selectRelevantPaths includes skills and rules for AI_WORKFLOW", () => {
  const tree = ["README.md", "skills/ponytail/SKILL.md", "AGENTS.md", "src/app.ts"];
  assert.deepEqual(selectRelevantPaths(tree, "AI_WORKFLOW"), [
    "README.md",
    "skills/ponytail/SKILL.md",
    "AGENTS.md",
  ]);
});

test("parseExtractionOutput parses fenced JSON, normalizes enums, and hydrates raw_content", () => {
  const raw = `Here is the result:
\`\`\`json
{
  "summary": "Minimalist coding discipline skill.",
  "install_guide": "agy plugin install https://github.com/dietrichgebert/ponytail",
  "tags": ["yagni", "skills"],
  "mermaid_diagram": "flowchart TD\\n  A-->B",
  "skill_artifacts": [
    {
      "name": "Ponytail",
      "file_path": "skills/ponytail/SKILL.md",
      "artifact_type": "INVALID_TYPE",
      "workflow_layer": "BEHAVIORAL_CONSTRAINT",
      "target_harnesses": ["Gemini CLI"],
      "slash_commands": ["/ponytail"],
      "hook_events": [],
      "core_directives": ["minimal-loc"],
      "token_footprint": "LOW",
      "summary": "Core skill"
    }
  ]
}
\`\`\``;

  const files = new Map([["skills/ponytail/SKILL.md", "# Ponytail\nBe lazy."]]);
  const result = parseExtractionOutput(raw, files, "AI_WORKFLOW");

  assert.equal(result.summary, "Minimalist coding discipline skill.");
  assert.equal(result.skill_artifacts.length, 1);
  assert.equal(result.skill_artifacts[0].artifact_type, "SKILL");
  assert.equal(result.skill_artifacts[0].raw_content, "# Ponytail\nBe lazy.");
});

test("parseExtractionOutput handles embedded bash fences inside install_guide", () => {
  const raw = `\`\`\`json
{
  "summary": "Tool with fenced install guide.",
  "install_guide": "\`\`\`bash\\nnpm install foo\\n\`\`\`",
  "tags": ["cli"],
  "mermaid_diagram": "flowchart TD\\n  A-->B",
  "skill_artifacts": []
}
\`\`\``;
  const result = parseExtractionOutput(raw, new Map(), "STANDALONE_TOOL");
  assert.equal(result.summary, "Tool with fenced install guide.");
  assert.match(result.install_guide, /npm install foo/);
});

test("parseExtractionOutput throws on missing summary", () => {
  assert.throws(() => parseExtractionOutput('{"tags": []}', new Map(), "STANDALONE_TOOL"));
});
