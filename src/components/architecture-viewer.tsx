"use client";

import { useEffect, useId, useState } from "react";
import { Check, Copy, ExternalLink, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { buildUrlSwapLinks } from "@/lib/github";
import { cn } from "@/lib/utils";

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
  const [zoom, setZoom] = useState(1);
  const [copied, setCopied] = useState(false);
  const [svg, setSvg] = useState<string>("");
  const [renderError, setRenderError] = useState<string | null>(null);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const renderId = useId().replace(/:/g, "");

  const embedUrl =
    buildUrlSwapLinks(owner, repoName).find((l) => l.label === embedSource)?.href ??
    `https://deepwiki.com/${owner}/${repoName}`;

  useEffect(() => {
    if (!mermaidDiagram || tab !== "mermaid") return;
    let cancelled = false;

    async function render() {
      try {
        const mermaid = (await import("mermaid")).default;
        mermaid.initialize({ startOnLoad: false, theme: "neutral", securityLevel: "strict" });
        const { svg: rendered } = await mermaid.render(`m-${renderId}`, mermaidDiagram!);
        if (!cancelled) {
          setSvg(rendered);
          setRenderError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setRenderError(err instanceof Error ? err.message : "Failed to render Mermaid diagram");
        }
      }
    }

    render();
    return () => {
      cancelled = true;
    };
  }, [mermaidDiagram, tab, renderId]);

  async function handleCopy() {
    if (!mermaidDiagram) return;
    await navigator.clipboard.writeText(mermaidDiagram);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <section className="rounded-lg border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5">
        <div className="inline-flex rounded-md border border-border bg-muted p-0.5">
          <button
            type="button"
            onClick={() => setTab("mermaid")}
            className={cn(
              "rounded px-3 py-1 text-xs font-medium transition",
              tab === "mermaid"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Native Mermaid Diagram
          </button>
          <button
            type="button"
            onClick={() => {
              setIframeLoaded(false);
              setTab("embed");
            }}
            className={cn(
              "rounded px-3 py-1 text-xs font-medium transition",
              tab === "embed"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Live DeepWiki / GitDiagram
          </button>
        </div>

        {tab === "mermaid" && mermaidDiagram && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.15).toFixed(2)))}
              title="Zoom out"
              className="rounded border border-border p-1.5 hover:bg-muted"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.5, +(z + 0.15).toFixed(2)))}
              title="Zoom in"
              className="rounded border border-border p-1.5 hover:bg-muted"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              title="Reset zoom"
              className="rounded border border-border p-1.5 hover:bg-muted"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="ml-1 inline-flex items-center gap-1 rounded border border-border px-2.5 py-1 text-xs font-medium hover:bg-muted"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy Mermaid"}
            </button>
          </div>
        )}

        {tab === "embed" && (
          <div className="flex items-center gap-2">
            <select
              value={embedSource}
              onChange={(e) => {
                setIframeLoaded(false);
                setEmbedSource(e.target.value as "DeepWiki" | "GitDiagram");
              }}
              className="rounded border border-input bg-background px-2 py-1 text-xs"
            >
              <option value="DeepWiki">DeepWiki</option>
              <option value="GitDiagram">GitDiagram</option>
            </select>
            <a
              href={embedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              Open externally
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}
      </div>

      <div className="p-4">
        {tab === "mermaid" ? (
          !mermaidDiagram ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No architecture diagram generated yet.
            </p>
          ) : renderError ? (
            <div className="space-y-2 text-sm">
              <p className="text-destructive">Diagram render failed: {renderError}</p>
              <pre className="overflow-x-auto rounded bg-muted p-3 text-xs">
                {mermaidDiagram}
              </pre>
            </div>
          ) : (
            <div className="max-h-[540px] overflow-auto">
              <div
                className="origin-top-left transition-transform"
                style={{ transform: `scale(${zoom})` }}
                dangerouslySetInnerHTML={{ __html: svg }}
              />
            </div>
          )
        ) : (
          <div className="space-y-2">
            {!iframeLoaded && (
              <div className="flex items-center justify-between rounded bg-muted px-3 py-2 text-xs text-muted-foreground">
                <span>Loading {embedSource}... (some sites block iframe embedding)</span>
                <a
                  href={embedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-foreground underline"
                >
                  Open in new tab
                </a>
              </div>
            )}
            <iframe
              src={embedUrl}
              title={`${embedSource} for ${owner}/${repoName}`}
              onLoad={() => setIframeLoaded(true)}
              className="h-[520px] w-full rounded border border-border bg-background"
              sandbox="allow-scripts allow-same-origin allow-popups"
            />
          </div>
        )}
      </div>
    </section>
  );
}
