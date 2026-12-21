"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LogOut, Plus, Settings, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { parseGitHubUrl, parseInstagramUrl } from "@/lib/github";
import type { RepoCategory } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function AdminQueueModal() {
  const [open, setOpen] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [repoUrl, setRepoUrl] = useState("");
  const [category, setCategory] = useState<RepoCategory>("AI_WORKFLOW");
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const hasSupabaseEnv = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  useEffect(() => {
    if (!hasSupabaseEnv) return;
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => setUserEmail(data.user?.email ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user?.email ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, [hasSupabaseEnv]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const isInstagram = Boolean(parseInstagramUrl(repoUrl));

  async function handleQueueSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg(null);
    const parsedGh = parseGitHubUrl(repoUrl);
    const parsedIg = parsedGh ? null : parseInstagramUrl(repoUrl);
    if (!parsedGh && !parsedIg) {
      setStatusMsg({
        type: "err",
        text: "Enter a valid https://github.com/{owner}/{repo} or https://www.instagram.com/p/{code} URL.",
      });
      return;
    }
    setBusy(true);
    try {
      if (parsedIg) {
        const { error } = await createClient().from("intake_queue").insert({
          url: parsedIg.canonicalUrl,
          shortcode: parsedIg.shortcode,
          status: "PENDING",
        });
        if (error) {
          const msg =
            error.code === "23505"
              ? `Instagram post ${parsedIg.shortcode} is already in the intake queue.`
              : error.message;
          setStatusMsg({ type: "err", text: msg });
          return;
        }
        setRepoUrl("");
        setStatusMsg({
          type: "ok",
          text: `Queued Instagram post ${parsedIg.shortcode} for repo extraction (PENDING).`,
        });
        return;
      }

      const { error } = await createClient().from("repositories").insert({
        url: parsedGh!.canonicalUrl,
        owner: parsedGh!.owner,
        repo_name: parsedGh!.repoName,
        category,
        status: "PENDING",
      });
      if (error) {
        const msg =
          error.code === "23505"
            ? `${parsedGh!.owner}/${parsedGh!.repoName} is already in the directory or queue.`
            : error.message;
        setStatusMsg({ type: "err", text: msg });
        return;
      }
      setRepoUrl("");
      setStatusMsg({ type: "ok", text: `Queued ${parsedGh!.owner}/${parsedGh!.repoName} (PENDING).` });
    } catch (err) {
      setStatusMsg({ type: "err", text: err instanceof Error ? err.message : "Failed to queue URL" });
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    await createClient().auth.signOut();
    setUserEmail(null);
    setOpen(false);
    setStatusMsg(null);
  }

  if (!userEmail) return null;

  return (
    <>
      <Link href="/admin" className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-background px-3 text-sm font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <Settings className="h-4 w-4" />
        Admin
      </Link>
      <Button variant="outline" onClick={() => { setStatusMsg(null); setOpen(true); }}>
        <Plus className="h-4 w-4" />
        Add Repo
      </Button>

      {open && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <Card className="w-full max-w-md p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-medium">Queue Repository or Instagram Post</h2>
              <Button variant="ghost" size="icon" aria-label="Close modal" onClick={() => setOpen(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>

            {statusMsg && (
              <div
                role="alert"
                className={`mb-4 rounded-md border px-3 py-2 text-xs ${
                  statusMsg.type === "ok"
                    ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                    : "border-destructive/40 bg-destructive/10 text-destructive"
                }`}
              >
                {statusMsg.text}
              </div>
            )}

            <form onSubmit={handleQueueSubmit} className="space-y-4">
              <label className="block space-y-1 text-xs font-medium">
                <span>GitHub or Instagram URL</span>
                <input
                  type="url"
                  required
                  placeholder="https://github.com/owner/repo or https://www.instagram.com/p/..."
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 font-mono text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </label>
              {isInstagram ? (
                <p className="rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                  Instagram post detected — the scheduled agent will extract GitHub repos and auto-detect their categories.
                </p>
              ) : (
                <label className="block space-y-1 text-xs font-medium">
                  <span>Category</span>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as RepoCategory)}
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="AI_WORKFLOW">AI_WORKFLOW (Skills, Rules, Hooks)</option>
                    <option value="STANDALONE_TOOL">STANDALONE_TOOL (Utility / App)</option>
                  </select>
                </label>
              )}
              <div className="flex items-center justify-between pt-1">
                <Button variant="ghost" size="sm" onClick={handleSignOut}>
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </Button>
                <Button type="submit" disabled={busy}>
                  {busy ? "Queueing..." : "Submit to Queue"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </>
  );
}
