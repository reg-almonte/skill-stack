import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Star, Code2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { Repository, SkillArtifact } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { UrlSwapToolbar } from "@/components/url-swap-toolbar";
import { ArchitectureViewer } from "@/components/architecture-viewer";
import { SkillExplorer } from "@/components/skill-explorer";

export const dynamic = "force-dynamic";

export default async function RepositoryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  if (!supabase) notFound();

  const { data: repoData } = await supabase
    .from("repositories")
    .select("*")
    .eq("id", id)
    .single();

  if (!repoData) notFound();
  const repo = repoData as Repository;

  let artifacts: SkillArtifact[] = [];
  if (repo.category === "AI_WORKFLOW") {
    const { data: artifactData } = await supabase
      .from("skill_artifacts")
      .select("*")
      .eq("repo_id", repo.id)
      .order("file_path", { ascending: true });
    artifacts = (artifactData ?? []) as SkillArtifact[];
  }

  return (
    <div className="space-y-6">
      <Link
        href="/"
        className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Directory
      </Link>

      <Card className="space-y-4 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-mono text-2xl font-semibold tracking-tight">
                {repo.owner}/{repo.repo_name}
              </h1>
              <Badge variant="secondary">
                {repo.category === "AI_WORKFLOW" ? "AI Workflow" : "Standalone Tool"}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {repo.summary || "No summary available."}
            </p>
          </div>

          <div className="flex items-center gap-4 text-sm">
            <span className="inline-flex items-center gap-1 tabular-nums text-muted-foreground">
              <Star className="h-4 w-4" />
              {repo.stars.toLocaleString()}
            </span>
            {repo.primary_language && (
              <span className="inline-flex items-center gap-1 text-muted-foreground">
                <Code2 className="h-4 w-4" />
                {repo.primary_language}
              </span>
            )}
            <a
              href={repo.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-xs font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              GitHub
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        <UrlSwapToolbar owner={repo.owner} repoName={repo.repo_name} />

        {repo.install_guide && (
          <div className="space-y-2 pt-2">
            <h2 className="text-base font-medium">Install Guide</h2>
            <pre className="overflow-x-auto rounded-md border border-border bg-muted p-3 font-mono text-xs">
              {repo.install_guide}
            </pre>
          </div>
        )}
      </Card>

      <section className="space-y-3">
        <h2 className="text-base font-medium">Architecture &amp; Wiki</h2>
        <ArchitectureViewer
          mermaidDiagram={repo.mermaid_diagram}
          owner={repo.owner}
          repoName={repo.repo_name}
        />
      </section>

      {repo.category === "AI_WORKFLOW" && (
        <SkillExplorer artifacts={artifacts} repoLabel={`${repo.owner}/${repo.repo_name}`} />
      )}
    </div>
  );
}
