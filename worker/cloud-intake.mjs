#!/usr/bin/env node
/**
 * Zero-dependency Instagram intake worker for Antigravity Remote Agents.
 * Downloads post carousel images via `instaloader` so the multimodal agent can
 * read them directly (no EasyOCR needed), extract GitHub repos, classify them,
 * and enqueue them into `repositories` as PENDING.
 *
 * Usage:
 *   node worker/cloud-intake.mjs --fetch
 *   node worker/cloud-intake.mjs --save <intake-id> <json-file>
 *   node worker/cloud-intake.mjs --fail <intake-id> "<reason>"
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const BUNDLE_PATH = resolve(process.cwd(), ".tmp-intake-pending.json");
const IMG_ROOT = resolve(process.cwd(), ".tmp-intake-media");
const IMAGE_EXTS = new Set([".webp", ".jpg", ".jpeg", ".png"]);
const VALID_CATEGORIES = new Set(["AI_WORKFLOW", "STANDALONE_TOOL"]);
const GITHUB_SLUG_RE = /^[A-Za-z0-9._-]+$/;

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

async function githubRepoExists(owner, repoName) {
  const headers = { Accept: "application/vnd.github+json", "User-Agent": "skill-stack-worker" };
  const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`https://api.github.com/repos/${owner}/${repoName}`, { headers });
  return res.ok;
}

export function parseGitHubRepoUrl(input) {
  if (typeof input !== "string") return null;
  let parsed;
  try {
    parsed = new URL(input.trim());
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:" || parsed.hostname !== "github.com") return null;
  const parts = parsed.pathname.split("/").filter(Boolean);
  if (parts.length < 2) return null;
  const owner = parts[0];
  const repoName = parts[1].replace(/\.git$/i, "");
  if (!GITHUB_SLUG_RE.test(owner) || !GITHUB_SLUG_RE.test(repoName)) return null;
  return { owner, repoName, canonicalUrl: `https://github.com/${owner}/${repoName}` };
}

export function parseIntakeOutput(raw) {
  const trimmed = raw.trim();
  const s = trimmed.indexOf("{");
  const e = trimmed.lastIndexOf("}");
  const parsed = JSON.parse(s !== -1 && e > s ? trimmed.slice(s, e + 1) : trimmed);
  if (!Array.isArray(parsed.repos)) {
    throw new Error("Intake JSON must contain a 'repos' array");
  }
  const seen = new Set();
  const results = [];
  for (const item of parsed.repos) {
    if (!item || typeof item !== "object") continue;
    const gh = parseGitHubRepoUrl(item.url);
    if (!gh || seen.has(gh.canonicalUrl.toLowerCase())) continue;
    seen.add(gh.canonicalUrl.toLowerCase());
    const category = VALID_CATEGORIES.has(item.category) ? item.category : "STANDALONE_TOOL";
    results.push({ ...gh, category });
  }
  return results;
}

function downloadPostImages(shortcode, targetDir) {
  mkdirSync(targetDir, { recursive: true });
  const bin = process.env.INSTALOADER_BIN || "instaloader";
  execFileSync(
    bin,
    [
      "--no-videos",
      "--no-metadata-json",
      "--no-compress-json",
      `--dirname-pattern=${targetDir}`,
      "--",
      `-${shortcode}`,
    ],
    { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }
  );
  const entries = readdirSync(targetDir).sort();
  const images = entries
    .filter((f) => IMAGE_EXTS.has(extname(f).toLowerCase()))
    .map((f) => join(targetDir, f));
  const captionFile = entries.find((f) => f.endsWith(".txt"));
  const caption = captionFile ? readFileSync(join(targetDir, captionFile), "utf8").trim() : "";
  return { images, caption };
}

async function main() {
  loadEnvFiles();

  const failIdx = process.argv.indexOf("--fail");
  if (failIdx !== -1) {
    const id = process.argv[failIdx + 1];
    const reason = process.argv[failIdx + 2] || "Failed to extract repositories";
    if (!id) throw new Error("Usage: --fail <intake-id> <reason>");
    await supabaseRest(`intake_queue?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "FAILED", error_message: reason.slice(0, 500) }),
    });
    console.log(`Marked intake ${id} as FAILED.`);
    return;
  }

  const saveIdx = process.argv.indexOf("--save");
  if (saveIdx !== -1) {
    const id = process.argv[saveIdx + 1];
    const jsonFile = process.argv[saveIdx + 2];
    if (!id || !jsonFile) throw new Error("Usage: --save <intake-id> <json-file>");

    const candidates = parseIntakeOutput(readFileSync(resolve(process.cwd(), jsonFile), "utf8"));
    const verified = [];
    for (const repo of candidates) {
      const exists = await githubRepoExists(repo.owner, repo.repoName);
      if (!exists) {
        console.warn(`Skipping non-existent GitHub repo: ${repo.canonicalUrl}`);
        continue;
      }
      await supabaseRest("repositories?on_conflict=url", {
        method: "POST",
        headers: { Prefer: "resolution=ignore-duplicates" },
        body: JSON.stringify({
          url: repo.canonicalUrl,
          owner: repo.owner,
          repo_name: repo.repoName,
          category: repo.category,
          status: "PENDING",
        }),
      });
      verified.push({ url: repo.canonicalUrl, category: repo.category });
    }

    await supabaseRest(`intake_queue?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({
        status: "ANALYZED",
        extracted_repos: verified,
        error_message: null,
      }),
    });

    if (existsSync(BUNDLE_PATH)) {
      const bundles = JSON.parse(readFileSync(BUNDLE_PATH, "utf8"));
      const match = bundles.find((b) => b.id === id);
      if (match?.dir && existsSync(match.dir)) {
        rmSync(match.dir, { recursive: true, force: true });
      }
    }

    console.log(`Saved intake ${id}: queued ${verified.length} verified repo(s).`);
    return;
  }

  if (!process.argv.includes("--fetch")) {
    console.error(
      "Usage: node worker/cloud-intake.mjs --fetch | --save <intake-id> <json-file> | --fail <intake-id> <reason>"
    );
    process.exit(1);
  }

  // shortcut: limit 5 posts per run to stay within Instagram rate limits; raise if using authenticated cookies.
  const pending = await supabaseRest(
    "intake_queue?select=*&status=eq.PENDING&order=created_at.asc&limit=5"
  );
  if (!pending || pending.length === 0) {
    console.log("No PENDING intake items in queue.");
    return;
  }

  const bundles = [];
  for (const item of pending) {
    console.log(`Downloading Instagram post ${item.shortcode}...`);
    await supabaseRest(`intake_queue?id=eq.${encodeURIComponent(item.id)}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "PROCESSING", error_message: null }),
    });
    const dir = join(IMG_ROOT, item.shortcode);
    try {
      const { images, caption } = downloadPostImages(item.shortcode, dir);
      if (images.length === 0) {
        throw new Error("No images downloaded from Instagram post");
      }
      bundles.push({
        id: item.id,
        url: item.url,
        shortcode: item.shortcode,
        dir,
        caption,
        images,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`Failed downloading ${item.shortcode}:`, msg);
      await supabaseRest(`intake_queue?id=eq.${encodeURIComponent(item.id)}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "FAILED", error_message: msg.slice(0, 500) }),
      });
    }
  }

  writeFileSync(BUNDLE_PATH, JSON.stringify(bundles, null, 2));
  console.log(`Wrote ${bundles.length} intake bundle(s) to ${BUNDLE_PATH}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
