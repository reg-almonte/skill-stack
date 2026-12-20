"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, Star, Code2, Layers, Wrench, GitCompare, Plus, Check } from "lucide-react";
import type { RepoCategory, Repository } from "@/lib/types";
import type { RepoArtifactSummary } from "@/app/page";
import { repoToComparable } from "@/lib/compatibility";
import { useStack } from "@/components/stack-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";

interface DirectoryBrowserProps {
  repositories: Repository[];
  artifactsByRepo: Record<string, RepoArtifactSummary[]>;
  configured: boolean;
}

export function DirectoryBrowser({
  repositories,
  artifactsByRepo,
  configured,
}: DirectoryBrowserProps) {
  const [activeTab, setActiveTab] = useState<RepoCategory>("AI_WORKFLOW");
  const [query, setQuery] = useState("");
  const { compareItems, stackItems, toggleCompare, toggleStack } = useStack();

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
    <div className="space-y-6 pb-16">
      {!configured && (
        <div role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          Supabase environment variables are not configured yet. Copy{" "}
          <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">.env.example</code>{" "}
          to <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">.env.local</code>{" "}
          and apply <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">supabase/migrations/001_initial_schema.sql</code>.
        </div>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <TabsList>
          <TabsTrigger active={activeTab === "AI_WORKFLOW"} onClick={() => setActiveTab("AI_WORKFLOW")}>
            <Layers className="h-4 w-4" />
            AI Skills &amp; Workflows ({aiCount})
          </TabsTrigger>
          <TabsTrigger active={activeTab === "STANDALONE_TOOL"} onClick={() => setActiveTab("STANDALONE_TOOL")}>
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
          {filtered.map((repo) => {
            const item = repoToComparable(repo, artifactsByRepo[repo.id] ?? []);
            const inCompare = compareItems.some((c) => c.id === item.id);
            const inStack = stackItems.some((s) => s.id === item.id);
            return (
              <Card key={repo.id} className="col-span-12 flex flex-col justify-between p-4 md:col-span-6 lg:col-span-4">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/repo/${repo.id}`}
                      className="font-mono text-sm font-semibold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {repo.owner}/{repo.repo_name}
                    </Link>
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs tabular-nums text-muted-foreground">
                      <Star className="h-3.5 w-3.5" />
                      {repo.stars.toLocaleString()}
                    </span>
                  </div>
                  <p className="line-clamp-3 text-sm text-muted-foreground">
                    {repo.summary || "No summary available yet."}
                  </p>
                </div>

                <div className="mt-4 space-y-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {repo.primary_language && (
                      <Badge variant="secondary">
                        <Code2 className="h-3 w-3" />
                        {repo.primary_language}
                      </Badge>
                    )}
                    {repo.tags.slice(0, 3).map((tag) => (
                      <Badge key={tag} variant="outline">{tag}</Badge>
                    ))}
                  </div>

                  {repo.category === "AI_WORKFLOW" && (
                    <div className="flex items-center gap-2 border-t border-border pt-3">
                      <Button variant={inCompare ? "secondary" : "outline"} size="sm" onClick={() => toggleCompare(item)}>
                        {inCompare ? <Check className="h-3.5 w-3.5" /> : <GitCompare className="h-3.5 w-3.5" />}
                        {inCompare ? "Comparing" : "Compare"}
                      </Button>
                      <Button variant={inStack ? "secondary" : "outline"} size="sm" onClick={() => toggleStack(item)}>
                        {inStack ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                        {inStack ? "In Stack" : "Add to Stack"}
                      </Button>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
