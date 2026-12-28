# Daymark

Private personal Life OS for planning days, tasks, habits, goals, personal finance, career, learning, health, and private reflection.

Live app: **https://life.karangholap.com**

## Modules

- **Planning:** Dashboard with live day line, Calendar (Day/Week/Month, events, time blocks), Tasks (subtasks, multi-day spans, recurrence, per-occurrence overrides), Habits (completed vs skipped vs missed, streak tracking), and Goals (milestones and explicit links).
- **Personal:** Finance (income, expenses, custom categories, monthly budgets, emergency fund, savings goals without double-counting, financial snapshots), FI Calculator (Conservative / Base / Optimistic scenarios and saved snapshots), Career (employment timeline, appraisals, job applications, interviews), Learning (technologies, topics, completion logs), and Health (weight, steps, activities, body measurements).
- **Reflection & Utilities:** Private Journal (prose never leaves `/journal` except inside the owner's full JSON backup export), Weekly Review (35/30/20/10/5 normalized score), Global Search (`Ctrl/⌘ + K`), inline Quick Add (`N` — Task, Expense, Habit, Weight/Steps), in-app notifications, Settings, JSON archive backup (all 35 tables), and 8 formula-safe CSV exports.

## Stack

- **Framework:** Next.js `16.5.3` (App Router, Turbopack, `proxy.ts`), React `19.3.1`, TypeScript (`strict`)
- **Styling:** Tailwind CSS `4`, Bricolage Grotesque & Instrument Sans (`next/font/google`), `lucide-react`, Recharts, `next-themes`, `sonner`
- **Backend:** Supabase (Postgres + Row Level Security across 35 public tables + Auth)
- **Validation & Tests:** Zod `4`, Vitest `5`
- **Hosting:** Cloudflare Workers via `@opennextjs/cloudflare` and `wrangler`

## Local development

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env.local` (see `.env.example`):

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
   ```

3. Apply all SQL migrations in `supabase/migrations/` in numeric order inside the Supabase SQL Editor.
4. Start the dev server:

   ```bash
   npm run dev
   ```

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start local Next.js dev server |
| `npm run build` | Standard Next.js production build |
| `npm run cf:build` | Build Cloudflare Worker bundle via OpenNext |
| `npm run cf:preview` | Preview Cloudflare Worker locally |
| `npm run cf:deploy` | Build and deploy to Cloudflare Workers |
| `npm run check:security` | Static RLS, auth, headers, backup, and journal-privacy audit |
| `npm run test` | Run Vitest unit tests |
| `npm run typecheck` | Run `next typegen && tsc --noEmit` |
| `npm run lint` | Run ESLint |

## Cloudflare Workers deployment

Configuration lives in `wrangler.jsonc` and `open-next.config.ts`.

- **Build command:** `npx opennextjs-cloudflare build`
- **Deploy command:** `npx opennextjs-cloudflare deploy`
- **Build variables** (*Settings → Builds → Variables and secrets* — required at build time so `NEXT_PUBLIC_*` values are baked into the client bundle):
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
  - `NEXT_PUBLIC_SITE_URL` *(optional, e.g. `https://life.karangholap.com` for canonical Open Graph URLs)*
- **Supabase Auth:** Configure Site URL and Redirect URLs under *Authentication → URL Configuration*, and keep public sign-ups disabled for single-user deployments.

## Privacy & security

- All 35 public Postgres tables enforce RLS with `anon` revoked, `to authenticated` policies, and `(select auth.uid())`.
- `getPrivateJournalEntries()` is strictly scoped to `/journal`. Dashboard, Global Search, and Weekly Review never read journal prose columns.
- Run `npm run check:security` to verify RLS, auth guards, security headers, backup coverage, and journal isolation.
