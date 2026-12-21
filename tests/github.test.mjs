import test from "node:test";
import assert from "node:assert/strict";
import { parseGitHubUrl, parseInstagramUrl } from "../.tmp-test/src/lib/github.js";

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

test("parseInstagramUrl accepts post and reel URLs and normalizes them", () => {
  assert.deepEqual(parseInstagramUrl("https://www.instagram.com/p/DhKZGsnIxZo/?igsh=abc"), {
    shortcode: "DhKZGsnIxZo",
    canonicalUrl: "https://www.instagram.com/p/DhKZGsnIxZo",
  });
  assert.deepEqual(parseInstagramUrl("https://instagram.com/reel/AbC_123-/"), {
    shortcode: "AbC_123-",
    canonicalUrl: "https://www.instagram.com/reel/AbC_123-",
  });
});

test("parseInstagramUrl rejects non-post or malformed Instagram URLs", () => {
  assert.equal(parseInstagramUrl("https://www.instagram.com/username/"), null);
  assert.equal(parseInstagramUrl("https://github.com/a/b"), null);
  assert.equal(parseInstagramUrl("http://www.instagram.com/p/DhKZGsnIxZo"), null);
});
