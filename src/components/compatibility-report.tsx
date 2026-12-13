import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import type { CompatibilityReportData } from "@/lib/compatibility";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export function CompatibilityReport({ report }: { report: CompatibilityReportData }) {
  const hasConflicts =
    report.slashCollisions.length > 0 ||
    report.hookCollisions.length > 0 ||
    report.contradictions.length > 0;

  return (
    <Card className="space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-medium">Compatibility &amp; Conflict Analyzer</h2>
        {report.synergyStatus === "HIGH_SYNERGY" ? (
          <Badge className="bg-emerald-600 text-white">
            <CheckCircle2 className="h-3.5 w-3.5" />
            High Synergy
          </Badge>
        ) : report.synergyStatus === "REDUNDANT" ? (
          <Badge variant="destructive">
            <AlertTriangle className="h-3.5 w-3.5" />
            Redundant Layer
          </Badge>
        ) : (
          <Badge variant="secondary">
            <Info className="h-3.5 w-3.5" />
            Moderate Synergy
          </Badge>
        )}
      </div>

      <p className="text-sm text-muted-foreground">{report.synergySummary}</p>

      <div className="grid grid-cols-12 gap-4 text-xs">
        <div className="col-span-12 rounded-md border border-border p-3 md:col-span-6">
          <p className="mb-1.5 font-medium">Command &amp; Hook Collisions</p>
          {report.slashCollisions.length === 0 && report.hookCollisions.length === 0 ? (
            <p className="inline-flex items-center gap-1 text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              No slash command or hook collisions
            </p>
          ) : (
            <div className="space-y-1 text-destructive">
              {report.slashCollisions.length > 0 && (
                <p className="font-mono">Commands: {report.slashCollisions.join(", ")}</p>
              )}
              {report.hookCollisions.length > 0 && (
                <p className="font-mono">Hooks: {report.hookCollisions.join(", ")}</p>
              )}
            </div>
          )}
        </div>

        <div className="col-span-12 rounded-md border border-border p-3 md:col-span-6">
          <p className="mb-1.5 font-medium">Directive Contradictions</p>
          {report.contradictions.length === 0 ? (
            <p className="inline-flex items-center gap-1 text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              No contradictory directives detected
            </p>
          ) : (
            <ul className="space-y-1 text-destructive">
              {report.contradictions.map((c, idx) => (
                <li key={idx}>
                  <AlertTriangle className="mr-1 inline h-3.5 w-3.5" />
                  <span className="font-mono">{c.pair.join(" vs ")}</span> ({c.items.join(" & ")})
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div
        className={`rounded-md border p-3 text-sm ${
          hasConflicts
            ? "border-amber-300 bg-amber-50 text-amber-950"
            : "border-border bg-muted/40 text-foreground"
        }`}
      >
        <span className="font-medium">Recommended Integration Strategy: </span>
        {report.strategy}
      </div>
    </Card>
  );
}
