#!/usr/bin/env node
/**
 * Zero-dependency cloud worker for Antigravity Remote Agents.
 * Requires NO `npm install`, NO `tsc`, and NO `registry.npmjs.org` access—only Node.js 18+ built-in fetch().
 *
 * Usage:
 *   node worker/cloud-queue.mjs --fetch
 *   node worker/cloud-queue.mjs --save <repo-id> <json-file>
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const BUNDLE_PATH = resolve(process.cwd(), ".tmp-worker-pending.json");
const DOC_RE = /(^|\/)(README|INSTALL)(\.md)?$/i;
const WORKFLOW_FILE_RE =
  /(^|\/)(SKILL\.md|AGENTS\.md|CLAUDE\.md|GEMINI\.md|\.cursorrules|hooks\.json|plugin\.json)$|^(skills|hooks|commands|\.agents|\.claude-plugin)\//i;
const MAX_FILES = 25;

const VALID_ARTIFACT_TYPES = new Set(["SKILL", "AGENT_PERSONA", "HOOK", "RULE_FILE"]);
const VALID_WORKFLOW_LAYERS = new Set([
  "MACRO_ORCHESTRATION",
  "HARNESS_HOOKS",
  "BEHAVIORAL_CONSTRAINT",
  "DOMAIN_UTILITY",
]);
const VALID_FOOTPRINTS = new Set(["LOW", "MEDIUM", "HIGH"]);

function loadEnvFiles() {
  for (const name of [".env.local", ".env"]) {
    const p = resolve(process.cwd(), name);
    if (!existsSync(p)) continue;
    for (const line of readFileSync(p, "utf8").split("\n")) {
      const t = line.trim();
      if (!t || t.startsWith("#")) continue;
      const eq = t.indexOf("=");
      if (eq === -1) continue;
      const k = t.slice(0, eq).trim();
      const v = t.slice(eq + 1).trim().replace(/^['"]|['"]$/g, "");
      if (!(k in process.env)) process.env[k] = v;
    }
  }
}

async function supabaseRest(path, options = {}) {
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!baseUrl || !serviceKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  }
  const res = await fetch(`${baseUrl}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    throw new Error(`Supabase REST ${path} failed (${res.status}): ${await res.text()}`);
  }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

async function ghJson(endpoint) {
  const headers = { Accept: "application/vnd.github+json", "User-Agent": "skill-stack-worker" };
  const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`https://api.github.com/${endpoint}`, { headers });
  if (!res.ok) throw new Error(`GitHub API ${endpoint} failed: HTTP ${res.status}`);
  return res.json();
}

function selectPaths(treePaths, category) {
  const docs = treePaths.filter((p) => DOC_RE.test(p));
  if (category === "STANDALONE_TOOL") return docs.slice(0, MAX_FILES);
  const wf = treePaths.filter((p) => WORKFLOW_FILE_RE.test(p) && !DOC_RE.test(p));
  return [...docs, ...wf].slice(0, MAX_FILES);
}

function buildPrompt(owner, repoName, category, treePaths, files) {
  const fileSections = Object.entries(files)
    .map(([p, c]) => `### FILE: ${p}\n\`\`\`\n${c.slice(0, 6000)}\n\`\`\``)
    .join("\n\n");
  const artifactSchema =
    category === "AI_WORKFLOW"
      ? `"skill_artifacts": [{"name":"string","file_path":"exact path","artifact_type":"SKILL|AGENT_PERSONA|HOOK|RULE_FILE","workflow_layer":"MACRO_ORCHESTRATION|HARNESS_HOOKS|BEHAVIORAL_CONSTRAINT|DOMAIN_UTILITY","target_harnesses":["Claude Code","Gemini CLI"],"slash_commands":["/cmd"],"hook_events":["PreToolUse"],"core_directives":["minimal-loc"],"token_footprint":"LOW|MEDIUM|HIGH","summary":"1-2 sentences"}]`
      : `"skill_artifacts": []`;
  return `Analyze GitHub repository ${owner}/${repoName} (category: ${category}).
Return ONLY valid JSON:
{
  "summary": "concise 2-3 sentence overview",
  "install_guide": "markdown snippet of primary install commands",
  "tags": ["tag1", "tag2"],
  "mermaid_diagram": "valid Mermaid flowchart TD diagram",
  ${artifactSchema}
}

Repository file tree (sample):
${treePaths.slice(0, 120).join("\n")}

Relevant files:
${fileSections}`;
}

function parseOutput(raw, files, category) {
  const trimmed = raw.trim();
  const s = trimmed.indexOf("{");
  const e = trimmed.lastIndexOf("}");
  const parsed = JSON.parse(s !== -1 && e > s ? trimmed.slice(s, e + 1) : trimmed);
  if (typeof parsed.summary !== "string" || !parsed.summary.trim()) {
    throw new Error("Extraction JSON missing non-empty 'summary'");
  }
  const asArr = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === "string") : []);
  const rawArtifacts =
    category === "AI_WORKFLOW" && Array.isArray(parsed.skill_artifacts)
      ? parsed.skill_artifacts
      : [];
  const skill_artifacts = rawArtifacts
    .filter((i) => i && typeof i === "object" && typeof i.file_path === "string" && i.file_path)
    .map((i) => ({
      name: typeof i.name === "string" && i.name ? i.name : i.file_path,
      file_path: i.file_path,
      artifact_type: VALID_ARTIFACT_TYPES.has(i.artifact_type) ? i.artifact_type : "SKILL",
      workflow_layer: VALID_WORKFLOW_LAYERS.has(i.workflow_layer)
        ? i.workflow_layer
        : "DOMAIN_UTILITY",
      target_harnesses: asArr(i.target_harnesses),
      slash_commands: asArr(i.slash_commands),
      hook_events: asArr(i.hook_events),
      core_directives: asArr(i.core_directives),
      token_footprint: VALID_FOOTPRINTS.has(i.token_footprint) ? i.token_footprint : "MEDIUM",
      summary: typeof i.summary === "string" ? i.summary : null,
      raw_content: files[i.file_path] ?? null,
    }));
  return {
    summary: parsed.summary.trim(),
    install_guide: typeof parsed.install_guide === "string" ? parsed.install_guide : "",
    tags: asArr(parsed.tags),
    mermaid_diagram:
      typeof parsed.mermaid_diagram === "string" && parsed.mermaid_diagram.trim()
        ? parsed.mermaid_diagram.trim()
        : "flowchart TD\n  Repo[Repository]",
    skill_artifacts,
  };
}

async function main() {
  loadEnvFiles();

  const saveIdx = process.argv.indexOf("--save");
  if (saveIdx !== -1) {
    const repoId = process.argv[saveIdx + 1];
    const jsonFile = process.argv[saveIdx + 2];
    if (!repoId || !jsonFile) throw new Error("Usage: --save <repo-id> <json-file>");
    const bundles = JSON.parse(readFileSync(BUNDLE_PATH, "utf8"));
    const bundle = bundles.find((b) => b.repo.id === repoId);
    if (!bundle) throw new Error(`Repo ${repoId} not found in ${BUNDLE_PATH}`);

    const extracted = parseOutput(
      readFileSync(resolve(process.cwd(), jsonFile), "utf8"),
      bundle.files,
      bundle.repo.category
    );

    if (bundle.repo.category === "AI_WORKFLOW") {
      await supabaseRest(`skill_artifacts?repo_id=eq.${encodeURIComponent(repoId)}`, {
        method: "DELETE",
      });
      if (extracted.skill_artifacts.length > 0) {
        const rows = extracted.skill_artifacts.map((a) => ({ ...a, repo_id: repoId }));
        await supabaseRest("skill_artifacts", { method: "POST", body: JSON.stringify(rows) });
      }
    }

    await supabaseRest(`repositories?id=eq.${encodeURIComponent(repoId)}`, {
      method: "PATCH",
      body: JSON.stringify({
        stars: bundle.meta.stars,
        primary_language: bundle.meta.primary_language,
        last_pushed_at: bundle.meta.last_pushed_at,
        summary: extracted.summary,
        install_guide: extracted.install_guide,
        mermaid_diagram: extracted.mermaid_diagram,
        tags: extracted.tags,
        status: "ANALYZED",
      }),
    });
    console.log(
      `Analyzed ${bundle.repo.owner}/${bundle.repo.repo_name} (${extracted.skill_artifacts.length} artifacts).`
    );
    return;
  }

  if (!process.argv.includes("--fetch")) {
    console.error("Usage: node worker/cloud-queue.mjs --fetch | --save <repo-id> <json-file>");
    process.exit(1);
  }

  const pending = await supabaseRest(
    "repositories?select=*&status=eq.PENDING&order=created_at.asc&limit=10"
  );
  if (!pending || pending.length === 0) {
    console.log("No PENDING repositories in queue.");
    return;
  }

  const bundles = [];
  for (const repo of pending) {
    console.log(`Fetching ${repo.owner}/${repo.repo_name}...`);
    await supabaseRest(`repositories?id=eq.${encodeURIComponent(repo.id)}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "PROCESSING" }),
    });
    try {
      const metaRaw = await ghJson(`repos/${repo.owner}/${repo.repo_name}`);
      const meta = {
        stars: typeof metaRaw.stargazers_count === "number" ? metaRaw.stargazers_count : 0,
        primary_language: typeof metaRaw.language === "string" ? metaRaw.language : null,
        last_pushed_at: typeof metaRaw.pushed_at === "string" ? metaRaw.pushed_at : null,
        default_branch:
          typeof metaRaw.default_branch === "string" ? metaRaw.default_branch : "main",
      };
      const treeRaw = await ghJson(
        `repos/${repo.owner}/${repo.repo_name}/git/trees/${encodeURIComponent(meta.default_branch)}?recursive=1`
      );
      const treePaths = (treeRaw.tree || [])
        .filter((i) => i.type === "blob" && typeof i.path === "string")
        .map((i) => i.path);
      const files = {};
      for (const p of selectPaths(treePaths, repo.category)) {
        try {
          const enc = p.split("/").map(encodeURIComponent).join("/");
          const f = await ghJson(`repos/${repo.owner}/${repo.repo_name}/contents/${enc}`);
          if (f.encoding === "base64" && typeof f.content === "string") {
            files[p] = Buffer.from(f.content, "base64").toString("utf8");
          }
        } catch {
          // Skip unreadable file
        }
      }
      bundles.push({
        repo,
        meta,
        files,
        prompt: buildPrompt(repo.owner, repo.repo_name, repo.category, treePaths, files),
      });
    } catch (err) {
      console.error(`Failed fetching ${repo.owner}/${repo.repo_name}:`, err);
      await supabaseRest(`repositories?id=eq.${encodeURIComponent(repo.id)}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "FAILED" }),
      });
    }
  }
  writeFileSync(BUNDLE_PATH, JSON.stringify(bundles, null, 2));
  console.log(`Wrote ${bundles.length} pending repo bundle(s) to ${BUNDLE_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
