"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";

interface AdminLoginFormProps {
  onSuccess: (email: string | null) => void;
  onStatus: (msg: { type: "ok" | "err"; text: string } | null) => void;
}

export function AdminLoginForm({ onSuccess, onStatus }: AdminLoginFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    onStatus(null);
    try {
      const { data, error } = await createClient().auth.signInWithPassword({ email, password });
      if (error) throw error;
      setPassword("");
      onSuccess(data.user?.email ?? null);
      onStatus({ type: "ok", text: "Signed in as Admin." });
    } catch (err) {
      onStatus({ type: "err", text: err instanceof Error ? err.message : "Login failed" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <label className="block space-y-1 text-xs font-medium">
        <span>Email</span>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </label>
      <label className="block space-y-1 text-xs font-medium">
        <span>Password</span>
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </label>
      <Button type="submit" disabled={busy} className="w-full">
        {busy ? "Signing in..." : "Sign In"}
      </Button>
    </form>
  );
}
