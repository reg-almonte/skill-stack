"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock, Loader2, Pencil, RotateCcw, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { IntakeItem, RepoStatus, Repository } from "@/lib/types";
import { AdminEditModal } from "@/components/admin-edit-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";

function StatusBadge({ status }: { status: RepoStatus }) {
  if (status === "ANALYZED") {
    return <Badge className="bg-emerald-600 text-white"><CheckCircle2 className="h-3 w-3" />ANALYZED</Badge>;
  }
  if (status === "FAILED") {
    return <Badge variant="destructive"><AlertTriangle className="h-3 w-3" />FAILED</Badge>;
  }
  if (status === "PROCESSING") {
    return <Badge variant="secondary"><Loader2 className="h-3 w-3 animate-spin" />PROCESSING</Badge>;
  }
  return <Badge variant="outline"><Clock className="h-3 w-3" />PENDING</Badge>;
}

export function AdminQueueTable({
  initialRepos,
  initialIntake = [],
}: {
  initialRepos: Repository[];
  initialIntake?: IntakeItem[];
}) {
  const [repos, setRepos] = useState<Repository[]>(initialRepos);
  const [intake, setIntake] = useState<IntakeItem[]>(initialIntake);
  const [statusFilter, setStatusFilter] = useState<"ALL" | RepoStatus>("ALL");
  const [editing, setEditing] = useState<Repository | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = statusFilter === "ALL" ? repos : repos.filter((r) => r.status === statusFilter);

  async function handleRequeueIntake(item: IntakeItem) {
    setError(null);
    const { error: err } = await createClient()
      .from("intake_queue")
      .update({ status: "PENDING", error_message: null })
      .eq("id", item.id);
    if (err) return setError(err.message);
    setIntake((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, status: "PENDING", error_message: null } : i))
    );
  }

  async function handleDeleteIntake(item: IntakeItem) {
    if (!window.confirm(`Delete Instagram intake item ${item.shortcode}?`)) return;
    setError(null);
    const { error: err } = await createClient().from("intake_queue").delete().eq("id", item.id);
    if (err) return setError(err.message);
    setIntake((prev) => prev.filter((i) => i.id !== item.id));
  }

  async function handleRequeue(repo: Repository) {
    setError(null);
    const { error: err } = await createClient()
      .from("repositories")
      .update({ status: "PENDING" })
      .eq("id", repo.id);
    if (err) return setError(err.message);
    setRepos((prev) => prev.map((r) => (r.id === repo.id ? { ...r, status: "PENDING" } : r)));
  }

  async function handleDelete(repo: Repository) {
    if (!window.confirm(`Delete ${repo.owner}/${repo.repo_name} and all its indexed artifacts?`)) return;
    setError(null);
    const { error: err } = await createClient().from("repositories").delete().eq("id", repo.id);
    if (err) return setError(err.message);
    setRepos((prev) => prev.filter((r) => r.id !== repo.id));
  }

  return (
    <div className="space-y-4">
      {error && (
        <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <TabsList>
          {(["ALL", "PENDING", "PROCESSING", "ANALYZED", "FAILED"] as const).map((st) => {
            const count = st === "ALL" ? repos.length : repos.filter((r) => r.status === st).length;
            return (
              <TabsTrigger key={st} active={statusFilter === st} onClick={() => setStatusFilter(st)}>
                {st} ({count})
              </TabsTrigger>
            );
          })}
        </TabsList>
      </div>

      {filtered.length === 0 ? (
        <Card className="border-dashed p-10 text-center text-sm text-muted-foreground">
          No repositories in this status.
        </Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="p-3 font-medium text-muted-foreground">Repository</th>
                <th className="p-3 font-medium text-muted-foreground">Category</th>
                <th className="p-3 font-medium text-muted-foreground">Status</th>
                <th className="p-3 text-right font-medium text-muted-foreground">Stars</th>
                <th className="p-3 font-medium text-muted-foreground">Actions</th>
                <th className="p-3 text-right font-medium text-muted-foreground">Danger</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((repo) => (
                <tr key={repo.id}>
                  <td className="p-3 font-mono font-medium">
                    <Link href={`/repo/${repo.id}`} className="hover:underline">
                      {repo.owner}/{repo.repo_name}
                    </Link>
                  </td>
                  <td className="p-3"><Badge variant="secondary">{repo.category}</Badge></td>
                  <td className="p-3"><StatusBadge status={repo.status} /></td>
                  <td className="p-3 text-right tabular-nums text-muted-foreground">
                    {repo.stars.toLocaleString()}
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-1.5">
                      <Button variant="outline" size="sm" onClick={() => setEditing(repo)}>
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      {repo.status !== "PENDING" && (
                        <Button variant="outline" size="sm" onClick={() => handleRequeue(repo)}>
                          <RotateCcw className="h-3.5 w-3.5" />
                          Re-queue
                        </Button>
                      )}
                    </div>
                  </td>
                  <td className="p-3 text-right">
                    <Button
                      variant="destructive"
                      size="sm"
                      aria-label={`Delete ${repo.owner}/${repo.repo_name}`}
                      onClick={() => handleDelete(repo)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {intake.length > 0 && (
        <div className="space-y-2 pt-4">
          <h2 className="text-sm font-medium">Instagram Intake Queue ({intake.length})</h2>
          <Card className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  <th className="p-3 font-medium text-muted-foreground">Post</th>
                  <th className="p-3 font-medium text-muted-foreground">Status</th>
                  <th className="p-3 font-medium text-muted-foreground">Extracted</th>
                  <th className="p-3 font-medium text-muted-foreground">Actions</th>
                  <th className="p-3 text-right font-medium text-muted-foreground">Danger</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {intake.map((item) => (
                  <tr key={item.id}>
                    <td className="p-3 font-mono">
                      <a href={item.url} target="_blank" rel="noreferrer" className="hover:underline">
                        {item.shortcode}
                      </a>
                      {item.error_message && (
                        <p className="mt-1 font-sans text-[11px] text-destructive">{item.error_message}</p>
                      )}
                    </td>
                    <td className="p-3"><StatusBadge status={item.status} /></td>
                    <td className="p-3 text-muted-foreground">
                      {Array.isArray(item.extracted_repos) ? `${item.extracted_repos.length} repo(s)` : "0 repo(s)"}
                    </td>
                    <td className="p-3">
                      {item.status !== "PENDING" && (
                        <Button variant="outline" size="sm" onClick={() => handleRequeueIntake(item)}>
                          <RotateCcw className="h-3.5 w-3.5" />
                          Re-queue
                        </Button>
                      )}
                    </td>
                    <td className="p-3 text-right">
                      <Button
                        variant="destructive"
                        size="sm"
                        aria-label={`Delete ${item.shortcode}`}
                        onClick={() => handleDeleteIntake(item)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {editing && (
        <AdminEditModal
          repo={editing}
          onClose={() => setEditing(null)}
          onSaved={(updated) => setRepos((prev) => prev.map((r) => (r.id === updated.id ? updated : r)))}
        />
      )}
    </div>
  );
}
