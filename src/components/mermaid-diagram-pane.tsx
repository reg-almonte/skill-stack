"use client";

import { useEffect, useId, useState } from "react";
import { Check, Code, Copy, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";

interface MermaidDiagramPaneProps {
  mermaidDiagram: string | null;
  repoLabel: string;
}

export function MermaidDiagramPane({ mermaidDiagram, repoLabel }: MermaidDiagramPaneProps) {
  const [zoom, setZoom] = useState(1);
  const [showRaw, setShowRaw] = useState(false);
  const [copied, setCopied] = useState(false);
  const [svg, setSvg] = useState("");
  const [renderError, setRenderError] = useState<string | null>(null);
  const renderId = useId().replace(/:/g, "");

  useEffect(() => {
    if (!mermaidDiagram || showRaw) return;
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
  }, [mermaidDiagram, showRaw, renderId]);

  async function handleCopy() {
    if (!mermaidDiagram) return;
    await navigator.clipboard.writeText(mermaidDiagram);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  if (!mermaidDiagram) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        No architecture diagram generated yet.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {!showRaw && (
          <>
            <Button
              variant="outline"
              size="icon"
              aria-label="Zoom out diagram"
              title="Zoom out"
              onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.15).toFixed(2)))}
            >
              <ZoomOut className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Zoom in diagram"
              title="Zoom in"
              onClick={() => setZoom((z) => Math.min(2.5, +(z + 0.15).toFixed(2)))}
            >
              <ZoomIn className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Reset diagram zoom"
              title="Reset zoom"
              onClick={() => setZoom(1)}
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          </>
        )}
        <Button variant="outline" size="sm" onClick={() => setShowRaw((v) => !v)}>
          <Code className="h-3.5 w-3.5" />
          {showRaw ? "View Diagram" : "Raw Code"}
        </Button>
        <Button variant="outline" size="sm" onClick={handleCopy}>
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy Mermaid"}
        </Button>
      </div>

      {showRaw || renderError ? (
        <div className="space-y-2 text-sm">
          {renderError && <p className="text-destructive">Diagram render failed: {renderError}</p>}
          <pre className="overflow-x-auto rounded-md border border-border bg-muted p-3 font-mono text-xs">
            {mermaidDiagram}
          </pre>
        </div>
      ) : (
        <div
          role="img"
          aria-label={`Architecture diagram for ${repoLabel}`}
          className="max-h-[540px] overflow-auto rounded-md border border-border bg-background p-2"
        >
          <div
            className="origin-top-left transition-transform"
            style={{ transform: `scale(${zoom})` }}
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        </div>
      )}
    </div>
  );
}
