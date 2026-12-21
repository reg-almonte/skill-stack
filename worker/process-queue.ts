import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { RepoCategory, Repository } from "../src/lib/types.js";
import { fetchRepoFile, fetchRepoMetadata, fetchRepoTree, type GitHubRepoMeta } from "./lib/gh.js";
import {
  buildExtractionPrompt,
  parseExtractionOutput,
  selectRelevantPaths,
} from "./lib/ingest.js";

const BUNDLE_PATH = resolve(process.cwd(), ".tmp-worker-pending.json");

interface FetchedRepoBundle {
  repo: Repository;
  meta: GitHubRepoMeta;
  files: Record<string, string>;
  prompt: string;
}

function loadEnvFiles() {
  for (const name of [".env.local", ".env"]) {
    const path = resolve(process.cwd(), name);
    if (!existsSync(path)) continue;
    for (const line of readFileSync(path, "utf8").split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim().replace(/^['"]|['"]$/g, "");
      if (!(key in process.env)) process.env[key] = val;
    }
  }
}

function runAiCli(prompt: string): string {
  const bin = process.env.GEMINI_CLI_BIN || "agy";
  const args = bin.endsWith("agy")
    ? ["-p", prompt, "--output-format", "text", "--disable-slash-commands"]
    : ["-p", prompt];
  return execFileSync(bin, args, { encoding: "utf8", maxBuffer: 10 * 1024 * 1024 });
}

const SEED_REPOS: Array<{ owner: string; repo_name: string; category: RepoCategory }> = [
  { owner: "affaan-m", repo_name: "everything-claude-code", category: "AI_WORKFLOW" },
  { owner: "bmad-code-org", repo_name: "BMAD-METHOD", category: "AI_WORKFLOW" },
  { owner: "dietrichgebert", repo_name: "ponytail", category: "AI_WORKFLOW" },
  { owner: "cjpais", repo_name: "Handy", category: "STANDALONE_TOOL" },
  { owner: "resemble-ai", repo_name: "chatterbox", category: "STANDALONE_TOOL" },
];

async function collectRepoBundle(repo: Repository): Promise<FetchedRepoBundle> {
  const meta = await fetchRepoMetadata(repo.owner, repo.repo_name);
  const treePaths = await fetchRepoTree(repo.owner, repo.repo_name, meta.default_branch);
  const selectedPaths = selectRelevantPaths(treePaths, repo.category);

  const filesMap = new Map<string, string>();
  for (const path of selectedPaths) {
    const content = await fetchRepoFile(repo.owner, repo.repo_name, path);
    if (content !== null) filesMap.set(path, content);
  }

  const prompt = buildExtractionPrompt({
    owner: repo.owner,
    repoName: repo.repo_name,
    category: repo.category,
    treePaths,
    files: filesMap,
  });

  return { repo, meta, files: Object.fromEntries(filesMap), prompt };
}

async function saveAnalyzedRepo(
  supabase: SupabaseClient,
  bundle: FetchedRepoBundle,
  rawAi: string
) {
  const filesMap = new Map(Object.entries(bundle.files));
  const extracted = parseExtractionOutput(rawAi, filesMap, bundle.repo.category);

  if (bundle.repo.category === "AI_WORKFLOW") {
    const { error: delErr } = await supabase
      .from("skill_artifacts")
      .delete()
      .eq("repo_id", bundle.repo.id);
    if (delErr) throw delErr;
    if (extracted.skill_artifacts.length > 0) {
      const rows = extracted.skill_artifacts.map((a) => ({ ...a, repo_id: bundle.repo.id }));
      const { error: artErr } = await supabase.from("skill_artifacts").insert(rows);
      if (artErr) throw artErr;
    }
  }

  const { error: upErr } = await supabase
    .from("repositories")
    .update({
      stars: bundle.meta.stars,
      primary_language: bundle.meta.primary_language,
      last_pushed_at: bundle.meta.last_pushed_at,
      summary: extracted.summary,
      install_guide: extracted.install_guide,
      mermaid_diagram: extracted.mermaid_diagram,
      tags: extracted.tags,
      status: "ANALYZED",
    })
    .eq("id", bundle.repo.id);

  if (upErr) throw upErr;
  console.log(
    `Analyzed ${bundle.repo.owner}/${bundle.repo.repo_name} (${extracted.skill_artifacts.length} artifacts).`
  );
}

async function main() {
  loadEnvFiles();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  }

  const supabase = createClient(supabaseUrl, serviceKey);

  // Cloud-agent save mode: npm run process-queue -- --save <repo-id> <json-file>
  const saveIdx = process.argv.indexOf("--save");
  if (saveIdx !== -1) {
    const repoId = process.argv[saveIdx + 1];
    const jsonFile = process.argv[saveIdx + 2];
    if (!repoId || !jsonFile) throw new Error("Usage: --save <repo-id> <json-file>");
    const bundles = JSON.parse(readFileSync(BUNDLE_PATH, "utf8")) as FetchedRepoBundle[];
    const bundle = bundles.find((b) => b.repo.id === repoId);
    if (!bundle) throw new Error(`Repo ${repoId} not found in ${BUNDLE_PATH}`);
    const rawAi = readFileSync(resolve(process.cwd(), jsonFile), "utf8");
    await saveAnalyzedRepo(supabase, bundle, rawAi);
    return;
  }

  if (process.argv.includes("--seed")) {
    for (const seed of SEED_REPOS) {
      const url = `https://github.com/${seed.owner}/${seed.repo_name}`;
      const { error: seedErr } = await supabase
        .from("repositories")
        .upsert({ url, ...seed, status: "PENDING" }, { onConflict: "url", ignoreDuplicates: true });
      if (seedErr) throw seedErr;
    }
    console.log(`Seeded ${SEED_REPOS.length} repositories (if missing).`);
  }

  if (process.argv.includes("--retry-failed")) {
    const { error: retryErr } = await supabase
      .from("repositories")
      .update({ status: "PENDING" })
      .eq("status", "FAILED");
    if (retryErr) throw retryErr;
    console.log("Reset FAILED repositories to PENDING.");
  }

  const { data: pending, error } = await supabase
    .from("repositories")
    .select("*")
    .eq("status", "PENDING")
    .order("created_at", { ascending: true })
    .limit(10);

  if (error) throw error;
  if (!pending || pending.length === 0) {
    console.log("No PENDING repositories in queue.");
    return;
  }

  // Cloud-agent fetch mode: writes .tmp-worker-pending.json for the Remote Agent to analyze directly.
  if (process.argv.includes("--fetch")) {
    const bundles: FetchedRepoBundle[] = [];
    for (const repo of pending as Repository[]) {
      console.log(`Fetching ${repo.owner}/${repo.repo_name}...`);
      await supabase.from("repositories").update({ status: "PROCESSING" }).eq("id", repo.id);
      try {
        bundles.push(await collectRepoBundle(repo));
      } catch (err) {
        console.error(`Failed fetching ${repo.owner}/${repo.repo_name}:`, err);
        await supabase.from("repositories").update({ status: "FAILED" }).eq("id", repo.id);
      }
    }
    writeFileSync(BUNDLE_PATH, JSON.stringify(bundles, null, 2));
    console.log(`Wrote ${bundles.length} pending repo bundle(s) to ${BUNDLE_PATH}`);
    return;
  }

  for (const repo of pending as Repository[]) {
    console.log(`Processing ${repo.owner}/${repo.repo_name}...`);
    await supabase.from("repositories").update({ status: "PROCESSING" }).eq("id", repo.id);
    try {
      const bundle = await collectRepoBundle(repo);
      const rawAi = runAiCli(bundle.prompt);
      await saveAnalyzedRepo(supabase, bundle, rawAi);
    } catch (err) {
      console.error(`Failed ${repo.owner}/${repo.repo_name}:`, err);
      await supabase.from("repositories").update({ status: "FAILED" }).eq("id", repo.id);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
