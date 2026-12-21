import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { IntakeItem, Repository } from "@/lib/types";
import { AdminQueueTable } from "@/components/admin-queue-table";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const supabase = await createClient();
  if (!supabase) redirect("/login");

  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) redirect("/login");

  const [{ data, error }, { data: intakeData }] = await Promise.all([
    supabase.from("repositories").select("*").order("updated_at", { ascending: false }),
    supabase.from("intake_queue").select("*").order("created_at", { ascending: false }),
  ]);

  return (
    <div className="space-y-6">
      <Link
        href="/"
        className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Directory
      </Link>

      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Admin Queue Management</h1>
        <p className="text-sm text-muted-foreground">
          Inspect queued or failed repositories, edit metadata, re-queue for CLI analysis, or delete entries.
        </p>
      </div>

      {error ? (
        <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          Failed to load repositories: {error.message}
        </div>
      ) : (
        <AdminQueueTable
          initialRepos={(data ?? []) as Repository[]}
          initialIntake={(intakeData ?? []) as IntakeItem[]}
        />
      )}
    </div>
  );
}
