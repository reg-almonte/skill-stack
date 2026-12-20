"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Download, Package, Trash2, X } from "lucide-react";
import { generateInstallScript, generateUnifiedAgentsMd } from "@/lib/compatibility";
import { useStack } from "@/components/stack-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";

export function StackCartDrawer() {
  const { stackItems, toggleStack, clearStack } = useStack();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"agents" | "install">("agents");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const output =
    tab === "agents" ? generateUnifiedAgentsMd(stackItems) : generateInstallScript(stackItems);

  async function handleCopy() {
    await navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  function handleDownload() {
    const filename = tab === "agents" ? "AGENTS.md" : "install-stack.sh";
    const blob = new Blob([output], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <Package className="h-4 w-4" />
        Stack Cart ({stackItems.length})
      </Button>

      {open && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="flex h-full w-full max-w-lg flex-col border-l border-border bg-card p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-medium">Stack Cart</h2>
                <Badge variant="secondary">{stackItems.length} selected</Badge>
              </div>
              <Button variant="ghost" size="icon" aria-label="Close Stack Cart" onClick={() => setOpen(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>

            {stackItems.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted-foreground">
                Add AI Workflow repos or skills to build a unified AGENTS.md and install script.
              </p>
            ) : (
              <div className="flex min-h-0 flex-1 flex-col gap-4">
                <div className="max-h-36 space-y-1.5 overflow-y-auto rounded-md border border-border p-2">
                  {stackItems.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-mono">
                        {item.label} <span className="text-muted-foreground">({item.sourceRepo})</span>
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove ${item.label}`}
                        onClick={() => toggleStack(item)}
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <TabsList>
                    <TabsTrigger active={tab === "agents"} onClick={() => setTab("agents")}>
                      AGENTS.md
                    </TabsTrigger>
                    <TabsTrigger active={tab === "install"} onClick={() => setTab("install")}>
                      install.sh
                    </TabsTrigger>
                  </TabsList>
                  <div className="flex items-center gap-1.5">
                    <Button variant="outline" size="sm" onClick={handleCopy}>
                      {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied ? "Copied" : "Copy"}
                    </Button>
                    <Button size="sm" onClick={handleDownload}>
                      <Download className="h-3.5 w-3.5" />
                      Export
                    </Button>
                  </div>
                </div>

                <pre className="min-h-0 flex-1 overflow-auto rounded-md border border-border bg-muted p-3 font-mono text-xs">
                  {output}
                </pre>

                <div className="flex justify-end border-t border-border pt-3">
                  <Button variant="destructive" size="sm" onClick={clearStack}>
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear Stack
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
