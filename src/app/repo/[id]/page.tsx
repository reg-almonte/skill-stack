import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Star, Code2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { Repository, SkillArtifact } from "@/lib/types";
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
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Directory
      </Link>

      <div className="space-y-4 rounded-lg border border-border bg-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold">
                {repo.owner}/{repo.repo_name}
              </h1>
              <span className="rounded bg-secondary px-2 py-0.5 text-xs font-medium">
                {repo.category === "AI_WORKFLOW" ? "AI Workflow" : "Standalone Tool"}
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              {repo.summary || "No summary available."}
            </p>
          </div>

          <div className="flex items-center gap-3 text-sm">
            <span className="inline-flex items-center gap-1 text-muted-foreground">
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
              className="inline-flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted"
            >
              GitHub
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        <UrlSwapToolbar owner={repo.owner} repoName={repo.repo_name} />

        {repo.install_guide && (
          <div className="space-y-1.5 pt-2">
            <h2 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Install Guide
            </h2>
            <pre className="overflow-x-auto rounded border border-border bg-muted p-3 text-xs">
              {repo.install_guide}
            </pre>
          </div>
        )}
      </div>

      <ArchitectureViewer
        mermaidDiagram={repo.mermaid_diagram}
        owner={repo.owner}
        repoName={repo.repo_name}
      />

      {repo.category === "AI_WORKFLOW" && <SkillExplorer artifacts={artifacts} />}
    </div>
  );
}
