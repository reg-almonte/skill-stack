import { createClient } from "@/lib/supabase/server";
import type { Repository, SkillArtifact } from "@/lib/types";
import { DirectoryBrowser } from "@/components/directory-browser";

export const dynamic = "force-dynamic";

export type RepoArtifactSummary = Pick<
  SkillArtifact,
  | "repo_id"
  | "workflow_layer"
  | "target_harnesses"
  | "slash_commands"
  | "hook_events"
  | "core_directives"
  | "token_footprint"
>;

export default async function HomePage() {
  const supabase = await createClient();

  if (!supabase) {
    return <DirectoryBrowser repositories={[]} artifactsByRepo={{}} configured={false} />;
  }

  const { data, error } = await supabase
    .from("repositories")
    .select("*")
    .eq("status", "ANALYZED")
    .order("stars", { ascending: false });

  if (error) {
    return (
      <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
        Failed to load repositories: {error.message}
      </div>
    );
  }

  const { data: artifactData } = await supabase
    .from("skill_artifacts")
    .select(
      "repo_id, workflow_layer, target_harnesses, slash_commands, hook_events, core_directives, token_footprint"
    );

  const artifactsByRepo: Record<string, RepoArtifactSummary[]> = {};
  for (const row of (artifactData ?? []) as RepoArtifactSummary[]) {
    if (!artifactsByRepo[row.repo_id]) artifactsByRepo[row.repo_id] = [];
    artifactsByRepo[row.repo_id].push(row);
  }

  return (
    <DirectoryBrowser
      repositories={(data ?? []) as Repository[]}
      artifactsByRepo={artifactsByRepo}
      configured={true}
    />
  );
}
