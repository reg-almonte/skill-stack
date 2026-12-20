# Changelog

## 0.1.1 (2026-12-20)
- **Whole-repo comparison rollup:** Aggregated `skill_artifacts` metadata (`target_harnesses`, `slash_commands`, `hook_events`, `token_footprint`, `workflow_layer`, `core_directives`) into `repoToComparable` so repository-level comparisons populate all matrix attributes.
- **Core Directives Matrix:** Added a dedicated aligned directives comparison table on `/compare` highlighting shared directives first.
- **Expandable Compare Footer:** Replaced the floating compare tray with a non-overlapping sticky footer on `/` and `/compare` with collapsed (`min-h-[56px]`) and expanded (`min-h-[144px]`) states via a right-side `^`/`v` toggle.
- **Dedicated Admin `/login` page:** Hidden the unauthenticated Admin Login button from the public header and moved login to `/login`; header displays **Add Repo to Queue** only while authenticated.
- **Worker reliability:** Fixed `extractJsonBlock` in `worker/lib/ingest.ts` to handle embedded markdown code fences inside `install_guide`, and added `--retry-failed` to `npm run process-queue`.
- **Docs:** Added `README.md` and `CHANGELOG.md`.

## 0.1.0 (2026-12-14)
- **Phase 1:** Next.js 15 + Tailwind CSS v3.4 + Supabase schema/RLS (`001_initial_schema.sql`), Public Directory, `/repo/[id]` detail page, URL-Swap toolbar, Mermaid/iframe viewer, and UI governance primitives.
- **Phase 2:** Local `gh` + `agy` CLI ingestion worker (`worker/process-queue.ts`) with `--seed` support.
- **Phase 3:** 2–4 item `/compare` matrix, deterministic Compatibility & Conflict Analyzer, and persistent Stack Cart (`AGENTS.md` + `install-stack.sh` export).
