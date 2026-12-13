import { createClient } from "@/lib/supabase/server";
import type { Repository } from "@/lib/types";
import { DirectoryBrowser } from "@/components/directory-browser";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const supabase = await createClient();

  if (!supabase) {
    return <DirectoryBrowser repositories={[]} configured={false} />;
  }

  const { data, error } = await supabase
    .from("repositories")
    .select("*")
    .eq("status", "ANALYZED")
    .order("stars", { ascending: false });

  if (error) {
    return (
      <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
        Failed to load repositories: {error.message}
      </div>
    );
  }

  return (
    <DirectoryBrowser
      repositories={(data ?? []) as Repository[]}
      configured={true}
    />
  );
}
