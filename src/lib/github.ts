export interface ParsedGitHubRepo {
  owner: string;
  repoName: string;
  canonicalUrl: string;
}

const GITHUB_SLUG_RE = /^[A-Za-z0-9._-]+$/;

/**
 * Parses and validates a GitHub repository URL (`https://github.com/{owner}/{repo}`).
 * Returns null for non-GitHub hosts or malformed paths.
 */
export function parseGitHubUrl(input: string): ParsedGitHubRepo | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:" || parsed.hostname !== "github.com") {
    return null;
  }

  const parts = parsed.pathname.split("/").filter(Boolean);
  if (parts.length < 2) return null;

  const owner = parts[0];
  const repoName = parts[1].replace(/\.git$/i, "");

  if (!GITHUB_SLUG_RE.test(owner) || !GITHUB_SLUG_RE.test(repoName)) {
    return null;
  }

  return {
    owner,
    repoName,
    canonicalUrl: `https://github.com/${owner}/${repoName}`,
  };
}

export interface ParsedInstagramPost {
  shortcode: string;
  canonicalUrl: string;
}

const IG_SHORTCODE_RE = /^[A-Za-z0-9_-]+$/;

/**
 * Parses and validates an Instagram post or reel URL (`https://www.instagram.com/p/{shortcode}`).
 */
export function parseInstagramUrl(input: string): ParsedInstagramPost | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (
    parsed.protocol !== "https:" ||
    (parsed.hostname !== "www.instagram.com" && parsed.hostname !== "instagram.com")
  ) {
    return null;
  }

  const parts = parsed.pathname.split("/").filter(Boolean);
  if (parts.length < 2 || (parts[0] !== "p" && parts[0] !== "reel")) return null;

  const shortcode = parts[1];
  if (!IG_SHORTCODE_RE.test(shortcode)) return null;

  return {
    shortcode,
    canonicalUrl: `https://www.instagram.com/${parts[0]}/${shortcode}`,
  };
}

export interface UrlSwapLink {
  label: string;
  href: string;
}

export function buildUrlSwapLinks(owner: string, repoName: string): UrlSwapLink[] {
  const slug = `${owner}/${repoName}`;
  return [
    { label: "GitDiagram", href: `https://gitdiagram.com/${slug}` },
    { label: "DeepWiki", href: `https://deepwiki.com/${slug}` },
    { label: "Gitingest", href: `https://gitingest.com/${slug}` },
    { label: "GitReverse", href: `https://gitreverse.com/${slug}` },
    { label: "GitHub.dev", href: `https://github.dev/${slug}` },
    { label: "Repowise", href: `https://repowise.dev/repo/${slug}` },
  ];
}
