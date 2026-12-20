"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { RepoCategory, Repository } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface AdminEditModalProps {
  repo: Repository;
  onClose: () => void;
  onSaved: (updated: Repository) => void;
}

export function AdminEditModal({ repo, onClose, onSaved }: AdminEditModalProps) {
  const [category, setCategory] = useState<RepoCategory>(repo.category);
  const [summary, setSummary] = useState(repo.summary ?? "");
  const [tags, setTags] = useState(repo.tags.join(", "));
  const [installGuide, setInstallGuide] = useState(repo.install_guide ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const parsedTags = tags.split(",").map((t) => t.trim()).filter(Boolean);

    const { data, error: err } = await createClient()
      .from("repositories")
      .update({
        category,
        summary: summary.trim() || null,
        tags: parsedTags,
        install_guide: installGuide.trim() || null,
      })
      .eq("id", repo.id)
      .select("*")
      .single();

    setBusy(false);
    if (err || !data) {
      setError(err?.message ?? "Failed to update repository");
      return;
    }
    onSaved(data as Repository);
    onClose();
  }

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <Card className="w-full max-w-lg p-6 shadow-lg">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-mono text-base font-medium">
            Edit {repo.owner}/{repo.repo_name}
          </h2>
          <Button variant="ghost" size="icon" aria-label="Close edit modal" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        {error && (
          <div role="alert" className="mb-4 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <label className="block space-y-1 text-xs font-medium">
            <span>Category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as RepoCategory)}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="AI_WORKFLOW">AI_WORKFLOW</option>
              <option value="STANDALONE_TOOL">STANDALONE_TOOL</option>
            </select>
          </label>
          <label className="block space-y-1 text-xs font-medium">
            <span>Summary</span>
            <textarea
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full rounded-md border border-input bg-background p-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
          <label className="block space-y-1 text-xs font-medium">
            <span>Tags (comma-separated)</span>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-background px-3 font-mono text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
          <label className="block space-y-1 text-xs font-medium">
            <span>Install Guide</span>
            <textarea
              rows={3}
              value={installGuide}
              onChange={(e) => setInstallGuide(e.target.value)}
              className="w-full rounded-md border border-input bg-background p-2.5 font-mono text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Saving..." : "Save Changes"}</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
