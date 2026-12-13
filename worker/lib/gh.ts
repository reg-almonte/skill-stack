import { execFileSync } from "node:child_process";

export interface GitHubRepoMeta {
  stars: number;
  primary_language: string | null;
  last_pushed_at: string | null;
  default_branch: string;
}

function runGhApi(endpoint: string): unknown {
  const out = execFileSync("gh", ["api", endpoint], {
    encoding: "utf8",
    maxBuffer: 10 * 1024 * 1024,
  });
  return JSON.parse(out);
}

export function fetchRepoMetadata(owner: string, repoName: string): GitHubRepoMeta {
  const data = runGhApi(`repos/${owner}/${repoName}`) as Record<string, unknown>;
  return {
    stars: typeof data.stargazers_count === "number" ? data.stargazers_count : 0,
    primary_language: typeof data.language === "string" ? data.language : null,
    last_pushed_at: typeof data.pushed_at === "string" ? data.pushed_at : null,
    default_branch: typeof data.default_branch === "string" ? data.default_branch : "main",
  };
}

export function fetchRepoTree(owner: string, repoName: string, branch: string): string[] {
  const data = runGhApi(
    `repos/${owner}/${repoName}/git/trees/${encodeURIComponent(branch)}?recursive=1`
  ) as { tree?: Array<{ path?: string; type?: string }> };

  return (data.tree ?? [])
    .filter((item) => item.type === "blob" && typeof item.path === "string")
    .map((item) => item.path!);
}

export function fetchRepoFile(owner: string, repoName: string, filePath: string): string | null {
  try {
    const encodedPath = filePath.split("/").map(encodeURIComponent).join("/");
    const data = runGhApi(`repos/${owner}/${repoName}/contents/${encodedPath}`) as {
      content?: string;
      encoding?: string;
    };
    if (data.encoding === "base64" && typeof data.content === "string") {
      return Buffer.from(data.content, "base64").toString("utf8");
    }
    return null;
  } catch {
    return null;
  }
}
