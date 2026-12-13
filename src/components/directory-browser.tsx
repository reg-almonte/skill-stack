"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, Star, Code2, Layers, Wrench } from "lucide-react";
import type { RepoCategory, Repository } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";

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
        <div
          role="alert"
          className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"
        >
          Supabase environment variables are not configured yet. Copy{" "}
          <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">.env.example</code>{" "}
          to <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">.env.local</code>{" "}
          and apply{" "}
          <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">
            supabase/migrations/001_initial_schema.sql
          </code>
          .
        </div>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <TabsList>
          <TabsTrigger
            active={activeTab === "AI_WORKFLOW"}
            onClick={() => setActiveTab("AI_WORKFLOW")}
          >
            <Layers className="h-4 w-4" />
            AI Skills &amp; Workflows ({aiCount})
          </TabsTrigger>
          <TabsTrigger
            active={activeTab === "STANDALONE_TOOL"}
            onClick={() => setActiveTab("STANDALONE_TOOL")}
          >
            <Wrench className="h-4 w-4" />
            Standalone Tools ({toolCount})
          </TabsTrigger>
        </TabsList>

        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            type="search"
            aria-label="Search repositories"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search repos, owners, or tags..."
            className="h-9 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="border-dashed p-10 text-center text-sm text-muted-foreground">
          {repositories.length === 0
            ? "No analyzed repositories yet. Sign in as Admin to queue a GitHub repository."
            : "No repositories match your current filter."}
        </Card>
      ) : (
        <div className="grid grid-cols-12 gap-4">
          {filtered.map((repo) => (
            <Link
              key={repo.id}
              href={`/repo/${repo.id}`}
              className="group col-span-12 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:col-span-6 lg:col-span-4"
            >
              <Card className="flex h-full flex-col justify-between p-4 transition hover:border-foreground/30">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-mono text-sm font-semibold group-hover:underline">
                      {repo.owner}/{repo.repo_name}
                    </h2>
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs tabular-nums text-muted-foreground">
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
                    <Badge variant="secondary">
                      <Code2 className="h-3 w-3" />
                      {repo.primary_language}
                    </Badge>
                  )}
                  {repo.tags.slice(0, 3).map((tag) => (
                    <Badge key={tag} variant="outline">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
