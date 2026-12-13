"use client";

import { useEffect, useState } from "react";
import { LogIn, LogOut, Plus, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { parseGitHubUrl } from "@/lib/github";
import type { RepoCategory } from "@/lib/types";

export function AdminQueueModal() {
  const [open, setOpen] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
    supabase.auth.getUser().then(({ data }) => {
      setUserEmail(data.user?.email ?? null);
    });
  }, [hasSupabaseEnv]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatusMsg(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      setUserEmail(data.user?.email ?? null);
      setPassword("");
      setStatusMsg({ type: "ok", text: "Signed in as Admin." });
    } catch (err) {
      setStatusMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Login failed",
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleQueueSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg(null);

    const parsed = parseGitHubUrl(repoUrl);
    if (!parsed) {
      setStatusMsg({
        type: "err",
        text: "Enter a valid https://github.com/{owner}/{repo} URL.",
      });
      return;
    }

    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("repositories").insert({
        url: parsed.canonicalUrl,
        owner: parsed.owner,
        repo_name: parsed.repoName,
        category,
        status: "PENDING",
      });
      if (error) throw error;
      setRepoUrl("");
      setStatusMsg({
        type: "ok",
        text: `Queued ${parsed.owner}/${parsed.repoName} (PENDING).`,
      });
    } catch (err) {
      setStatusMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to queue repository",
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    setUserEmail(null);
    setStatusMsg(null);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setStatusMsg(null);
          setOpen(true);
        }}
        disabled={!hasSupabaseEnv}
        className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-sm font-medium hover:bg-muted disabled:opacity-50"
      >
        {userEmail ? <Plus className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
        {userEmail ? "Add Repo to Queue" : "Admin Login"}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg border border-border bg-card p-5 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold">
                {userEmail ? "Queue GitHub Repository" : "Admin Login"}
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded p-1 hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {statusMsg && (
              <div
                className={`mb-4 rounded border px-3 py-2 text-xs ${
                  statusMsg.type === "ok"
                    ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                    : "border-destructive/40 bg-destructive/10 text-destructive"
                }`}
              >
                {statusMsg.text}
              </div>
            )}

            {!userEmail ? (
              <form onSubmit={handleLogin} className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-medium">Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Password</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
                >
                  {busy ? "Signing in..." : "Sign In"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleQueueSubmit} className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-medium">GitHub URL</label>
                  <input
                    type="url"
                    required
                    placeholder="https://github.com/dietrichgebert/ponytail"
                    value={repoUrl}
                    onChange={(e) => setRepoUrl(e.target.value)}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as RepoCategory)}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="AI_WORKFLOW">AI_WORKFLOW (Skills, Rules, Hooks)</option>
                    <option value="STANDALONE_TOOL">STANDALONE_TOOL (Utility / App)</option>
                  </select>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign out ({userEmail})
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
                  >
                    {busy ? "Queueing..." : "Add to Queue"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
