"use client";

import { useState } from "react";
import { Check, ChevronDown, ChevronRight, FileCode2, GitCompare, Plus } from "lucide-react";
import type { SkillArtifact } from "@/lib/types";
import { artifactToComparable } from "@/lib/compatibility";
import { useStack } from "@/components/stack-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface SkillExplorerProps {
  artifacts: SkillArtifact[];
  repoLabel: string;
}

export function SkillExplorer({ artifacts, repoLabel }: SkillExplorerProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [layerFilter, setLayerFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [footprintFilter, setFootprintFilter] = useState("ALL");
  const { compareItems, stackItems, toggleCompare, toggleStack } = useStack();

  if (artifacts.length === 0) {
    return (
      <Card className="p-6 text-center text-sm text-muted-foreground">
        No file-level skill artifacts indexed yet.
      </Card>
    );
  }

  const filtered = artifacts.filter((a) => {
    if (layerFilter !== "ALL" && a.workflow_layer !== layerFilter) return false;
    if (typeFilter !== "ALL" && a.artifact_type !== typeFilter) return false;
    if (footprintFilter !== "ALL" && a.token_footprint !== footprintFilter) return false;
    return true;
  });

  return (
    <section className="space-y-3 pb-16">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-medium">
          Indexed Skill Artifacts ({filtered.length} of {artifacts.length})
        </h2>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select aria-label="Filter by type" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="h-8 rounded-md border border-input bg-background px-2">
            <option value="ALL">All Types</option>
            <option value="SKILL">SKILL</option>
            <option value="AGENT_PERSONA">AGENT_PERSONA</option>
            <option value="HOOK">HOOK</option>
            <option value="RULE_FILE">RULE_FILE</option>
          </select>
          <select aria-label="Filter by layer" value={layerFilter} onChange={(e) => setLayerFilter(e.target.value)} className="h-8 rounded-md border border-input bg-background px-2">
            <option value="ALL">All Layers</option>
            <option value="MACRO_ORCHESTRATION">MACRO_ORCHESTRATION</option>
            <option value="HARNESS_HOOKS">HARNESS_HOOKS</option>
            <option value="BEHAVIORAL_CONSTRAINT">BEHAVIORAL_CONSTRAINT</option>
            <option value="DOMAIN_UTILITY">DOMAIN_UTILITY</option>
          </select>
          <select aria-label="Filter by token footprint" value={footprintFilter} onChange={(e) => setFootprintFilter(e.target.value)} className="h-8 rounded-md border border-input bg-background px-2">
            <option value="ALL">All Footprints</option>
            <option value="LOW">LOW</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="HIGH">HIGH</option>
          </select>
        </div>
      </div>

      <Card className="divide-y divide-border">
        {filtered.map((artifact) => {
          const isOpen = expandedId === artifact.id;
          const item = artifactToComparable(artifact, repoLabel);
          const inCompare = compareItems.some((c) => c.id === item.id);
          const inStack = stackItems.some((s) => s.id === item.id);

          return (
            <div key={artifact.id}>
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-muted/50">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setExpandedId(isOpen ? null : artifact.id)}
                  className="min-w-0 flex-1 space-y-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    {isOpen ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}
                    <span className="text-sm font-medium">{artifact.name}</span>
                    <Badge variant="secondary">{artifact.artifact_type}</Badge>
                    <Badge variant="outline">{artifact.workflow_layer}</Badge>
                    <Badge variant="outline">{artifact.token_footprint} tokens</Badge>
                  </div>
                  <p className="flex items-center gap-1.5 pl-6 font-mono text-xs text-muted-foreground">
                    <FileCode2 className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{artifact.file_path}</span>
                  </p>
                </button>

                <div className="flex shrink-0 items-center gap-1.5">
                  <Button variant={inCompare ? "secondary" : "outline"} size="sm" onClick={() => toggleCompare(item)}>
                    {inCompare ? <Check className="h-3.5 w-3.5" /> : <GitCompare className="h-3.5 w-3.5" />}
                    {inCompare ? "Comparing" : "Compare"}
                  </Button>
                  <Button variant={inStack ? "secondary" : "outline"} size="sm" onClick={() => toggleStack(item)}>
                    {inStack ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                    {inStack ? "In Stack" : "Stack"}
                  </Button>
                </div>
              </div>

              {isOpen && (
                <div className="space-y-3 border-t border-border bg-muted/20 px-4 py-3 pl-10 text-sm">
                  {artifact.summary && <p className="text-muted-foreground">{artifact.summary}</p>}
                  <div className="flex flex-wrap gap-4 text-xs">
                    {artifact.target_harnesses.length > 0 && <div><span className="font-medium">Harnesses: </span>{artifact.target_harnesses.join(", ")}</div>}
                    {artifact.slash_commands.length > 0 && <div><span className="font-medium">Commands: </span><span className="font-mono">{artifact.slash_commands.join(", ")}</span></div>}
                    {artifact.hook_events.length > 0 && <div><span className="font-medium">Hooks: </span><span className="font-mono">{artifact.hook_events.join(", ")}</span></div>}
                    {artifact.core_directives.length > 0 && <div><span className="font-medium">Directives: </span>{artifact.core_directives.join(", ")}</div>}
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
