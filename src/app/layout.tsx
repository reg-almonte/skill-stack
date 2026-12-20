import type { Metadata } from "next";
import Link from "next/link";
import { AdminQueueModal } from "@/components/admin-queue-modal";
import { CompareTray } from "@/components/compare-tray";
import { StackCartDrawer } from "@/components/stack-cart-drawer";
import { StackProvider } from "@/components/stack-context";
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
      <body className="flex min-h-screen flex-col bg-background text-foreground">
        <StackProvider>
          <header className="border-b border-border bg-card">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
              <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
                <span className="rounded bg-primary px-2 py-0.5 text-xs text-primary-foreground">
                  HUB
                </span>
                <span>AI Skill &amp; Tool Intelligence Hub</span>
              </Link>
              <div className="flex items-center gap-2">
                <StackCartDrawer />
                <AdminQueueModal />
              </div>
            </div>
          </header>
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
          <CompareTray />
        </StackProvider>
      </body>
    </html>
  );
}
