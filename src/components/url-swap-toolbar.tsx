import { ExternalLink } from "lucide-react";
import { buildUrlSwapLinks } from "@/lib/github";

interface UrlSwapToolbarProps {
  owner: string;
  repoName: string;
}

export function UrlSwapToolbar({ owner, repoName }: UrlSwapToolbarProps) {
  const links = buildUrlSwapLinks(owner, repoName);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        URL-Swap:
      </span>
      {links.map((item) => (
        <a
          key={item.label}
          href={item.href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-secondary/60 px-3 text-xs font-medium text-secondary-foreground transition hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {item.label}
          <ExternalLink className="h-3 w-3 opacity-60" />
        </a>
      ))}
    </div>
  );
}
