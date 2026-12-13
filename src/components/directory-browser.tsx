"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, Star, Code2, Layers, Wrench } from "lucide-react";
import type { RepoCategory, Repository } from "@/lib/types";
import { cn } from "@/lib/utils";

interface DirectoryBrowserProps {
  repositories: Repository[];
  configured: boolean;
}

export function DirectoryBrowser({ repositories, configured }: DirectoryBrowserProps) {
  const [activeTab, setActiveTab] = useState<RepoCategory>("AI_WORKFLOW");
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const filtered = repositories.filter((repo) => {
    if (repo.category !== activeTab) return false;
    if (!q) return true;
    return (
      repo.repo_name.toLowerCase().includes(q) ||
      repo.owner.toLowerCase().includes(q) ||
      (repo.summary?.toLowerCase().includes(q) ?? false) ||
      repo.tags.some((t) => t.toLowerCase().includes(q))
    );
  });

  const aiCount = repositories.filter((r) => r.category === "AI_WORKFLOW").length;
  const toolCount = repositories.filter((r) => r.category === "STANDALONE_TOOL").length;

  return (
    <div className="space-y-6">
      {!configured && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          Supabase environment variables are not configured yet. Copy{" "}
          <code className="rounded bg-amber-100 px-1 py-0.5">.env.example</code> to{" "}
          <code className="rounded bg-amber-100 px-1 py-0.5">.env.local</code> and apply{" "}
          <code className="rounded bg-amber-100 px-1 py-0.5">
            supabase/migrations/001_initial_schema.sql
          </code>
          .
        </div>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-lg border border-border bg-muted p-1">
          <button
            type="button"
            onClick={() => setActiveTab("AI_WORKFLOW")}
            className={cn(
              "inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition",
              activeTab === "AI_WORKFLOW"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Layers className="h-4 w-4" />
            AI Skills &amp; Workflows ({aiCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("STANDALONE_TOOL")}
            className={cn(
              "inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition",
              activeTab === "STANDALONE_TOOL"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Wrench className="h-4 w-4" />
            Standalone Tools ({toolCount})
          </button>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search repos, owners, or tags..."
            className="w-full rounded-md border border-input bg-background py-2 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          {repositories.length === 0
            ? "No analyzed repositories yet. Sign in as Admin to queue a GitHub repository."
            : "No repositories match your current filter."}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((repo) => (
            <Link
              key={repo.id}
              href={`/repo/${repo.id}`}
              className="group flex flex-col justify-between rounded-lg border border-border bg-card p-4 transition hover:border-foreground/30 hover:shadow-sm"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-semibold group-hover:underline">
                    {repo.owner}/{repo.repo_name}
                  </h2>
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
                    <Star className="h-3.5 w-3.5" />
                    {repo.stars.toLocaleString()}
                  </span>
                </div>
                <p className="line-clamp-3 text-sm text-muted-foreground">
                  {repo.summary || "No summary available yet."}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-1.5">
                {repo.primary_language && (
                  <span className="inline-flex items-center gap-1 rounded bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">
                    <Code2 className="h-3 w-3" />
                    {repo.primary_language}
                  </span>
                )}
                {repo.tags.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    className="rounded border border-border px-2 py-0.5 text-xs text-muted-foreground"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
