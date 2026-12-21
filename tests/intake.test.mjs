import test from "node:test";
import assert from "node:assert/strict";
import { parseIntakeOutput } from "../worker/cloud-intake.mjs";

test("parseIntakeOutput extracts, deduplicates, and normalizes repos", () => {
  const raw = `\`\`\`json
  {
    "repos": [
      { "url": "https://github.com/kunchenguid/reav.git", "category": "AI_WORKFLOW" },
      { "url": "https://github.com/kunchenguid/reav", "category": "STANDALONE_TOOL" },
      { "url": "https://github.com/erkamyaman/sleepytoken", "category": "UNKNOWN" },
      { "url": "https://not-github.com/foo/bar", "category": "AI_WORKFLOW" }
    ]
  }
  \`\`\``;

  assert.deepEqual(parseIntakeOutput(raw), [
    {
      owner: "kunchenguid",
      repoName: "reav",
      canonicalUrl: "https://github.com/kunchenguid/reav",
      category: "AI_WORKFLOW",
    },
    {
      owner: "erkamyaman",
      repoName: "sleepytoken",
      canonicalUrl: "https://github.com/erkamyaman/sleepytoken",
      category: "STANDALONE_TOOL",
    },
  ]);
});

test("parseIntakeOutput throws when repos array is missing", () => {
  assert.throws(() => parseIntakeOutput("{}"), /repos/);
});
