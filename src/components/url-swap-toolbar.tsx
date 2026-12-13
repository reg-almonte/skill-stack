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
          className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary/60 px-3 py-1 text-xs font-medium text-secondary-foreground transition hover:bg-secondary"
        >
          {item.label}
          <ExternalLink className="h-3 w-3 opacity-60" />
        </a>
      ))}
    </div>
  );
}
