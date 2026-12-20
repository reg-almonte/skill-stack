"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { AdminLoginForm } from "@/components/admin-login-form";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function AdminLoginPage() {
  const router = useRouter();
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const hasSupabaseEnv = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  useEffect(() => {
    if (!hasSupabaseEnv) return;
    createClient().auth.getUser().then(({ data }) => setUserEmail(data.user?.email ?? null));
  }, [hasSupabaseEnv]);

  async function handleSignOut() {
    await createClient().auth.signOut();
    setUserEmail(null);
    setStatusMsg({ type: "ok", text: "Signed out." });
  }

  return (
    <div className="mx-auto max-w-md py-12">
      <Card className="space-y-4 p-6">
        <h1 className="text-2xl font-semibold tracking-tight">Admin Login</h1>

        {!hasSupabaseEnv ? (
          <p className="text-sm text-muted-foreground">
            Supabase environment variables are not configured.
          </p>
        ) : (
          <>
            {statusMsg && (
              <div
                role="alert"
                className={`rounded-md border px-3 py-2 text-xs ${
                  statusMsg.type === "ok"
                    ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                    : "border-destructive/40 bg-destructive/10 text-destructive"
                }`}
              >
                {statusMsg.text}
              </div>
            )}

            {userEmail ? (
              <div className="space-y-4 text-sm">
                <p className="text-muted-foreground">
                  Signed in as <span className="font-mono text-foreground">{userEmail}</span>.
                </p>
                <div className="flex items-center justify-between gap-2">
                  <Link
                    href="/"
                    className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                  >
                    Go to Directory
                  </Link>
                  <Button variant="outline" onClick={handleSignOut}>
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </Button>
                </div>
              </div>
            ) : (
              <AdminLoginForm
                onSuccess={(email) => {
                  setUserEmail(email);
                  router.push("/");
                }}
                onStatus={setStatusMsg}
              />
            )}
          </>
        )}
      </Card>
    </div>
  );
}
