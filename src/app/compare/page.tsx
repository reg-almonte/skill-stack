"use client";

import Link from "next/link";
import { ArrowLeft, Plus } from "lucide-react";
import { analyzeCompatibility } from "@/lib/compatibility";
import { useStack } from "@/components/stack-context";
import { CompatibilityReport } from "@/components/compatibility-report";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function ComparePage() {
  const { compareItems, toggleCompare, toggleStack, stackItems } = useStack();

  if (compareItems.length < 2) {
    return (
      <div className="space-y-4">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />
          Back to Directory
        </Link>
        <Card className="p-10 text-center text-sm text-muted-foreground">
          Select 2 to 4 AI Workflow repositories or skills to compare side-by-side.
        </Card>
      </div>
    );
  }

  const report = analyzeCompatibility(compareItems);

  return (
    <div className="space-y-6 pb-16">
      <div className="flex items-center justify-between gap-4">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />
          Back to Directory
        </Link>
        <Badge variant="secondary">{compareItems.length} of 4 compared</Badge>
      </div>

      <h1 className="text-2xl font-semibold tracking-tight">AI Workflow Comparison</h1>

      <CompatibilityReport report={report} />

      <Card className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-border bg-muted/40">
              <th className="p-3 font-medium text-muted-foreground">Attribute</th>
              {compareItems.map((item) => (
                <th key={item.id} className="min-w-[180px] p-3 font-mono font-semibold">
                  <div className="flex items-center justify-between gap-2">
                    <span>{item.label}</span>
                    <Button variant="ghost" size="sm" onClick={() => toggleCompare(item)}>
                      Remove
                    </Button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            <tr>
              <td className="p-3 font-medium">Source Repo</td>
              {compareItems.map((i) => (
                <td key={i.id} className="p-3 font-mono text-muted-foreground">{i.sourceRepo}</td>
              ))}
            </tr>
            <tr>
              <td className="p-3 font-medium">Workflow Layer</td>
              {compareItems.map((i) => (
                <td key={i.id} className="p-3">{i.workflowLayer ?? "Repo-level"}</td>
              ))}
            </tr>
            <tr>
              <td className="p-3 font-medium">Token Footprint</td>
              {compareItems.map((i) => (
                <td key={i.id} className="p-3">{i.tokenFootprint ?? "—"}</td>
              ))}
            </tr>
            <tr>
              <td className="p-3 font-medium">Target Harnesses</td>
              {compareItems.map((i) => (
                <td key={i.id} className="p-3">{i.targetHarnesses.join(", ") || "—"}</td>
              ))}
            </tr>
            <tr>
              <td className="p-3 font-medium">Slash Commands</td>
              {compareItems.map((i) => (
                <td key={i.id} className="p-3 font-mono">{i.slashCommands.join(", ") || "—"}</td>
              ))}
            </tr>
            <tr>
              <td className="p-3 font-medium">Hook Events</td>
              {compareItems.map((i) => (
                <td key={i.id} className="p-3 font-mono">{i.hookEvents.join(", ") || "—"}</td>
              ))}
            </tr>
            <tr>
              <td className="p-3 font-medium">Core Directives</td>
              {compareItems.map((i) => (
                <td key={i.id} className="p-3">{i.coreDirectives.join(", ") || "—"}</td>
              ))}
            </tr>
            <tr>
              <td className="p-3 font-medium">Stack Cart</td>
              {compareItems.map((i) => {
                const inStack = stackItems.some((s) => s.id === i.id);
                return (
                  <td key={i.id} className="p-3">
                    <Button variant={inStack ? "secondary" : "outline"} size="sm" onClick={() => toggleStack(i)}>
                      <Plus className="h-3.5 w-3.5" />
                      {inStack ? "In Stack" : "Add to Stack"}
                    </Button>
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </Card>
    </div>
  );
}
