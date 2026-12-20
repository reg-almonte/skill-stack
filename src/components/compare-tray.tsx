"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, ChevronUp, GitCompare, X } from "lucide-react";
import { useStack } from "@/components/stack-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function CompareTray() {
  const pathname = usePathname();
  const { compareItems, toggleCompare, clearCompare } = useStack();
  const [expanded, setExpanded] = useState(false);

  if (pathname !== "/" && pathname !== "/compare") return null;
  if (compareItems.length === 0) return null;

  return (
    <footer
      className={cn(
        "sticky bottom-0 z-30 border-t border-border bg-card transition-all",
        expanded ? "min-h-[144px]" : "min-h-[56px]"
      )}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{compareItems.length} of 4 selected</Badge>
            {!expanded &&
              compareItems.map((item) => (
                <span
                  key={item.id}
                  className="inline-flex items-center gap-1 rounded-md border border-border bg-muted px-2 py-1 font-mono text-xs"
                >
                  {item.label}
                  <button
                    type="button"
                    aria-label={`Remove ${item.label} from compare`}
                    onClick={() => toggleCompare(item)}
                    className="rounded p-0.5 hover:bg-background"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={clearCompare}>
              Clear
            </Button>
            {pathname !== "/compare" &&
              (compareItems.length >= 2 ? (
                <Link
                  href="/compare"
                  className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <GitCompare className="h-3.5 w-3.5" />
                  Compare Selected
                </Link>
              ) : (
                <span className="text-xs text-muted-foreground">Select at least 2</span>
              ))}
            <Button
              variant="ghost"
              size="icon"
              aria-label={expanded ? "Collapse compare footer" : "Expand compare footer"}
              aria-expanded={expanded}
              onClick={() => setExpanded((v) => !v)}
            >
              {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        {expanded && (
          <div className="grid grid-cols-12 gap-2">
            {compareItems.map((item) => (
              <div
                key={item.id}
                className="col-span-12 flex items-center justify-between gap-2 rounded-md border border-border bg-muted/50 px-3 py-2 text-xs sm:col-span-6 lg:col-span-3"
              >
                <div className="min-w-0">
                  <p className="truncate font-mono font-medium">{item.label}</p>
                  <p className="truncate text-muted-foreground">
                    {item.workflowLayer ?? item.sourceRepo}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove ${item.label} from compare`}
                  onClick={() => toggleCompare(item)}
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </footer>
  );
}
