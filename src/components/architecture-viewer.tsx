"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { buildUrlSwapLinks } from "@/lib/github";
import { Card } from "@/components/ui/card";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MermaidDiagramPane } from "@/components/mermaid-diagram-pane";

interface ArchitectureViewerProps {
  mermaidDiagram: string | null;
  owner: string;
  repoName: string;
}

export function ArchitectureViewer({
  mermaidDiagram,
  owner,
  repoName,
}: ArchitectureViewerProps) {
  const [tab, setTab] = useState<"mermaid" | "embed">("mermaid");
  const [embedSource, setEmbedSource] = useState<"DeepWiki" | "GitDiagram">("DeepWiki");

  const embedUrl =
    buildUrlSwapLinks(owner, repoName).find((l) => l.label === embedSource)?.href ??
    `https://deepwiki.com/${owner}/${repoName}`;

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5">
        <TabsList>
          <TabsTrigger active={tab === "mermaid"} onClick={() => setTab("mermaid")}>
            Native Mermaid Diagram
          </TabsTrigger>
          <TabsTrigger active={tab === "embed"} onClick={() => setTab("embed")}>
            Live DeepWiki / GitDiagram
          </TabsTrigger>
        </TabsList>

        {tab === "embed" && (
          <div className="flex items-center gap-2">
            <select
              aria-label="Embed source"
              value={embedSource}
              onChange={(e) => setEmbedSource(e.target.value as "DeepWiki" | "GitDiagram")}
              className="h-8 rounded-md border border-input bg-background px-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="DeepWiki">DeepWiki</option>
              <option value="GitDiagram">GitDiagram</option>
            </select>
            <a
              href={embedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Open in New Tab
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}
      </div>

      <div className="p-4">
        {tab === "mermaid" ? (
          <MermaidDiagramPane
            mermaidDiagram={mermaidDiagram}
            repoLabel={`${owner}/${repoName}`}
          />
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
              <span>If the embed is blocked by frame headers, open {embedSource} directly.</span>
              <a
                href={embedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-foreground underline"
              >
                Open in New Tab
              </a>
            </div>
            <iframe
              src={embedUrl}
              title={`${embedSource} for ${owner}/${repoName}`}
              className="h-[520px] w-full rounded-md border border-border bg-background"
              sandbox="allow-scripts allow-same-origin allow-popups"
            />
          </div>
        )}
      </div>
    </Card>
  );
}
