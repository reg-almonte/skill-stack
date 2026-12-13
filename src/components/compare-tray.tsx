"use client";

import Link from "next/link";
import { GitCompare, X } from "lucide-react";
import { useStack } from "@/components/stack-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function CompareTray() {
  const { compareItems, toggleCompare, clearCompare } = useStack();
  if (compareItems.length === 0) return null;

  return (
    <div className="fixed bottom-4 left-1/2 z-40 flex w-[92vw] max-w-3xl -translate-x-1/2 flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3 shadow-lg">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">{compareItems.length} of 4 selected</Badge>
        {compareItems.map((item) => (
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
        {compareItems.length >= 2 ? (
          <Link
            href="/compare"
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <GitCompare className="h-3.5 w-3.5" />
            Compare Selected
          </Link>
        ) : (
          <span className="text-xs text-muted-foreground">Select at least 2</span>
        )}
      </div>
    </div>
  );
}
