# AI Skill & Tool Intelligence Hub

Web directory, compatibility analyzer, and local CLI ingestion pipeline for cataloging **AI Skills & Agentic Workflows** (`AI_WORKFLOW`) and **Standalone Developer Tools** (`STANDALONE_TOOL`) from GitHub.

All AI enrichment runs locally through the GitHub CLI (`gh`) and Antigravity / Gemini CLI (`agy`) so the web application never requires server-side LLM API keys.

---

## Tech Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS v3.4, `lucide-react`, `mermaid`
- **Database & Auth:** Supabase (PostgreSQL + `pgvector`, Auth, Row Level Security)
- **Local Ingestion Worker:** Node.js / TypeScript CLI (`worker/process-queue.ts`) using `gh` and `agy` (or `gemini`)

---

## Project Structure

```text
source-code/
├── src/
│   ├── app/                     # Next.js App Router pages (/, /compare, /repo/[id])
│   ├── components/
│   │   ├── ui/                  # Shared UI primitives (Button, Badge, Card, Tabs, Skeleton)
│   │   └── ...                  # Directory, ArchitectureViewer, SkillExplorer, StackCartDrawer, Admin modal
│   └── lib/
│       ├── supabase/            # Browser & server Supabase clients
│       ├── compatibility.ts     # Synergy, collision, contradiction checks & Stack Cart exporters
│       ├── github.ts            # GitHub URL parser & URL-Swap link builder
│       └── types.ts             # Database & domain TypeScript interfaces
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql
├── worker/
│   ├── lib/
│   │   ├── gh.ts                # gh api wrappers (metadata, recursive tree, raw files)
│   │   └── ingest.ts            # Relevant path filter, prompt builder, JSON output parser
│   └── process-queue.ts         # Local queue worker & --seed support
└── tests/                       # Zero-dependency Node unit tests (node --test)
```

---

## Prerequisites

- **Node.js** 18.18+ (Node 20+ recommended)
- **GitHub CLI (`gh`)** authenticated (`gh auth login`)
- **Antigravity CLI (`agy`)** or `gemini` CLI authenticated locally (required only for running the ingestion worker)
- A **Supabase** project

---

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your Supabase project values:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
ADMIN_USER_ID=your-admin-uuid
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
GEMINI_CLI_BIN=agy
```

> **Note:** `SUPABASE_SERVICE_ROLE_KEY` is used only by the local CLI worker (`worker/process-queue.ts`) and is never exposed to the Next.js client.

### 3. Apply Database Schema & RLS

Run `supabase/migrations/001_initial_schema.sql` in your Supabase **SQL Editor**. This creates:
- `pgvector` extension
- `repositories` and `skill_artifacts` tables
- Row Level Security policies restricting anonymous reads to `status = 'ANALYZED'` and writes to `admin_users`

### 4. Create the Admin User

1. In Supabase Dashboard → **Authentication → Users → Add user**, create an email/password user (auto-confirm it) and copy its **User UID**.
2. Register that UID in `admin_users` via the Supabase **SQL Editor**:

```sql
INSERT INTO admin_users (user_id) VALUES ('<your-admin-user-uuid>');
```

---

## Running Locally

### Start the Web App

```bash
npm run dev
```

Open `http://localhost:3000`. To sign in as Admin, navigate to **`http://localhost:3000/login`**—once authenticated, **Add Repo to Queue** appears in the header.

### Seed & Process the Ingestion Queue

Queue the 5 default seed repositories (`everything-claude-code`, `BMAD-METHOD`, `ponytail`, `Handy`, `chatterbox`) and process all `PENDING` entries:

```bash
npm run process-queue -- --seed
```

To process only newly queued repositories, or retry any `FAILED` entries:

```bash
npm run process-queue
npm run process-queue -- --retry-failed
```

---

## Testing & Verification

```bash
npm test              # Runs unit tests in tests/*.test.mjs
npx tsc --noEmit      # Type-checks app and worker
npm run build         # Production Next.js build
```

---

## Updating & Extending

- **Database changes:** Add incremental SQL files under `supabase/migrations/` and update `src/lib/types.ts` to match.
- **UI components:** Reuse primitives in `src/components/ui/`, keep components under 150 lines, and preserve two-track separation (`STANDALONE_TOOL` entries never expose Compare or Stack Cart controls).
- **Compatibility rules:** Add new directive contradiction pairs or scoring rules in `src/lib/compatibility.ts` and cover them in `tests/compatibility.test.mjs`.
- **Ingestion pipeline:** Adjust file selection patterns or prompt schemas in `worker/lib/ingest.ts` and cover them in `tests/ingest.test.mjs`.
