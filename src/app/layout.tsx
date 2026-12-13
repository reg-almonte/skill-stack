import type { Metadata } from "next";
import Link from "next/link";
import { AdminQueueModal } from "@/components/admin-queue-modal";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Skill & Tool Intelligence Hub",
  description:
    "Catalog, analyze, and operationalize AI skills, agent workflows, and developer tools.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-foreground">
        <header className="border-b border-border bg-card">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
            <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
              <span className="rounded bg-primary px-2 py-0.5 text-xs text-primary-foreground">
                HUB
              </span>
              <span>AI Skill &amp; Tool Intelligence Hub</span>
            </Link>
            <AdminQueueModal />
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
