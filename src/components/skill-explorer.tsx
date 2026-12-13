"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, FileCode2 } from "lucide-react";
import type { SkillArtifact } from "@/lib/types";

interface SkillExplorerProps {
  artifacts: SkillArtifact[];
}

export function SkillExplorer({ artifacts }: SkillExplorerProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (artifacts.length === 0) {
    return (
      <section className="rounded-lg border border-border bg-card p-6 text-center text-sm text-muted-foreground">
        No file-level skill artifacts indexed yet.
      </section>
    );
  }

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">
        Indexed Skill Artifacts ({artifacts.length})
      </h2>
      <div className="divide-y divide-border rounded-lg border border-border bg-card">
        {artifacts.map((artifact) => {
          const isOpen = expandedId === artifact.id;
          return (
            <div key={artifact.id}>
              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? null : artifact.id)}
                className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left hover:bg-muted/50"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {isOpen ? (
                      <ChevronDown className="h-4 w-4 shrink-0" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0" />
                    )}
                    <span className="font-medium">{artifact.name}</span>
                    <span className="rounded bg-secondary px-2 py-0.5 text-xs">
                      {artifact.artifact_type}
                    </span>
                    <span className="rounded border border-border px-2 py-0.5 text-xs text-muted-foreground">
                      {artifact.workflow_layer}
                    </span>
                    <span className="rounded border border-border px-2 py-0.5 text-xs text-muted-foreground">
                      {artifact.token_footprint} tokens
                    </span>
                  </div>
                  <p className="flex items-center gap-1.5 pl-6 text-xs text-muted-foreground">
                    <FileCode2 className="h-3.5 w-3.5" />
                    <code>{artifact.file_path}</code>
                  </p>
                </div>
              </button>

              {isOpen && (
                <div className="space-y-3 border-t border-border bg-muted/20 px-4 py-3 pl-10 text-sm">
                  {artifact.summary && <p className="text-muted-foreground">{artifact.summary}</p>}

                  <div className="flex flex-wrap gap-4 text-xs">
                    {artifact.target_harnesses.length > 0 && (
                      <div>
                        <span className="font-medium">Harnesses: </span>
                        {artifact.target_harnesses.join(", ")}
                      </div>
                    )}
                    {artifact.slash_commands.length > 0 && (
                      <div>
                        <span className="font-medium">Commands: </span>
                        {artifact.slash_commands.join(", ")}
                      </div>
                    )}
                    {artifact.hook_events.length > 0 && (
                      <div>
                        <span className="font-medium">Hooks: </span>
                        {artifact.hook_events.join(", ")}
                      </div>
                    )}
                    {artifact.core_directives.length > 0 && (
                      <div>
                        <span className="font-medium">Directives: </span>
                        {artifact.core_directives.join(", ")}
                      </div>
                    )}
                  </div>

                  {artifact.raw_content && (
                    <pre className="max-h-72 overflow-auto rounded border border-border bg-background p-3 text-xs">
                      {artifact.raw_content}
                    </pre>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
