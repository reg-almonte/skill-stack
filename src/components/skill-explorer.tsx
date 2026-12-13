"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, FileCode2 } from "lucide-react";
import type { SkillArtifact } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

interface SkillExplorerProps {
  artifacts: SkillArtifact[];
}

export function SkillExplorer({ artifacts }: SkillExplorerProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (artifacts.length === 0) {
    return (
      <Card className="p-6 text-center text-sm text-muted-foreground">
        No file-level skill artifacts indexed yet.
      </Card>
    );
  }

  return (
    <section className="space-y-3">
      <h2 className="text-base font-medium">Indexed Skill Artifacts ({artifacts.length})</h2>
      <Card className="divide-y divide-border">
        {artifacts.map((artifact) => {
          const isOpen = expandedId === artifact.id;
          return (
            <div key={artifact.id}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setExpandedId(isOpen ? null : artifact.id)}
                className="flex min-h-[44px] w-full items-center justify-between gap-4 px-4 py-3 text-left hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {isOpen ? (
                      <ChevronDown className="h-4 w-4 shrink-0" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0" />
                    )}
                    <span className="text-sm font-medium">{artifact.name}</span>
                    <Badge variant="secondary">{artifact.artifact_type}</Badge>
                    <Badge variant="outline">{artifact.workflow_layer}</Badge>
                    <Badge variant="outline">{artifact.token_footprint} tokens</Badge>
                  </div>
                  <p className="flex items-center gap-1.5 pl-6 font-mono text-xs text-muted-foreground">
                    <FileCode2 className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{artifact.file_path}</span>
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
                        <span className="font-mono">{artifact.slash_commands.join(", ")}</span>
                      </div>
                    )}
                    {artifact.hook_events.length > 0 && (
                      <div>
                        <span className="font-medium">Hooks: </span>
                        <span className="font-mono">{artifact.hook_events.join(", ")}</span>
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
                    <pre className="max-h-72 overflow-auto rounded-md border border-border bg-background p-3 font-mono text-xs">
                      {artifact.raw_content}
                    </pre>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </Card>
    </section>
  );
}
