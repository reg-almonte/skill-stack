import test from "node:test";
import assert from "node:assert/strict";
import { parseGitHubUrl } from "../.tmp-test/src/lib/github.js";

test("parseGitHubUrl accepts valid GitHub repo URLs and strips .git", () => {
  assert.deepEqual(parseGitHubUrl("https://github.com/dietrichgebert/ponytail.git"), {
    owner: "dietrichgebert",
    repoName: "ponytail",
    canonicalUrl: "https://github.com/dietrichgebert/ponytail",
  });
});

test("parseGitHubUrl rejects non-GitHub or malformed URLs", () => {
  assert.equal(parseGitHubUrl("http://github.com/a/b"), null);
  assert.equal(parseGitHubUrl("https://gitlab.com/a/b"), null);
  assert.equal(parseGitHubUrl("https://github.com/only-owner"), null);
  assert.equal(parseGitHubUrl("not a url"), null);
});
