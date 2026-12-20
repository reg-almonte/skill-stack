import { Check, Minus } from "lucide-react";
import type { ComparableItem } from "@/lib/compatibility";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export function DirectivesMatrix({ items }: { items: ComparableItem[] }) {
  const counts = new Map<string, number>();
  for (const item of items) {
    const seen = new Set(item.coreDirectives.map((d) => d.trim().toLowerCase()).filter(Boolean));
    for (const d of seen) counts.set(d, (counts.get(d) ?? 0) + 1);
  }

  const directives = Array.from(counts.entries()).sort((a, b) => {
    if (b[1] !== a[1]) return b[1] - a[1];
    return a[0].localeCompare(b[0]);
  });

  if (directives.length === 0) {
    return null;
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-medium">Core Directives Matrix</h2>
        <span className="text-xs text-muted-foreground">
          Shared directives appear first
        </span>
      </div>

      <Card className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-border bg-muted/40">
              <th className="p-3 font-medium text-muted-foreground">Directive</th>
              {items.map((item) => (
                <th key={item.id} className="min-w-[160px] p-3 font-mono font-semibold">
                  {item.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {directives.map(([directive, count]) => (
              <tr key={directive} className={count >= 2 ? "bg-muted/20" : undefined}>
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-medium">{directive}</span>
                    {count >= 2 && <Badge variant="secondary">Shared ({count})</Badge>}
                  </div>
                </td>
                {items.map((item) => {
                  const hasDirective = item.coreDirectives.some(
                    (d) => d.trim().toLowerCase() === directive
                  );
                  return (
                    <td key={item.id} className="p-3">
                      {hasDirective ? (
                        <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                          <Check className="h-3.5 w-3.5" />
                          Yes
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-muted-foreground">
                          <Minus className="h-3.5 w-3.5" />
                          —
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </section>
  );
}
