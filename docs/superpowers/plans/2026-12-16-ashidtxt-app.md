# ashidtxt App Implementation Plan

> **For agentic workers:** Implement natively in this session. Keep each slice buildable and verify it before moving on.

**Goal:** Build the ashidtxt writing feed with public reading, Google sign-in, admin publishing, comments, likes, reports, and banner uploads to Supabase Storage.

**Architecture:** Next.js App Router renders feed and post pages on the server for SEO and Open Graph metadata. Supabase SSR handles cookie-aware server auth, while small client components own filters and interactions. The existing tables remain the data contract; an additive SQL migration fills the policy/storage gaps required by the specified workflows.

**Tech Stack:** Next.js, TypeScript, Tailwind CSS, Supabase (`@supabase/ssr`, `@supabase/supabase-js`), `react-markdown`, Lucide icons, Vitest.

**Spec:** `structure_base.txt` and the detailed requirements in the user's request.

## Global Constraints

- Site name: `ashidtxt`; feed width 640px and reader width 680px.
- Public routes: `/`, `/post/[slug]`, `/login`; protected editor: `/write`, restricted to `profiles.role = 'admin'`.
- Use existing `profiles`, `posts`, `likes`, `comments`, and `reports` tables.
- Article content is Markdown rendered with `react-markdown`; do not add a rich-text editor.
- Upload banner images to the existing/public Supabase Storage bucket `posted_image`.
- Never expose the Supabase service-role key in browser code.
- Do not invent posts, people, statistics, or testimonials; empty states use real states and initials as avatar fallbacks.

## Review Focus

- Missing Supabase environment: pages must fail into an honest setup/empty state, not crash.
- Missing profile after OAuth: treat the user as non-admin and never expose `/write`.
- Storage RLS or bucket mismatch: show upload failure and retain form state.
- Existing table policies: public like counts, draft editing, admin delete, and image uploads need explicit policies.
- User-provided Markdown and report/comment content: render safely and validate required fields.

## Design Direction

Reading this as: a text-first writing/community feed for readers and one admin, in an editorial style, dial ENERGY 1 / RHYTHM 2 / MOTION 1.

Use a crisp light canvas and ink typography for long reading sessions; Newsreader gives titles an editorial voice while DM Sans keeps controls compact. Coral marks the one key interaction accent. A narrow central column follows the requested reading width, while light/dark mode stays user-controlled. Use the site name as a text wordmark and initials for missing avatars; no generated brand or people imagery.

## Approaches

- **Next.js App Router + Supabase SSR (chosen):** preserves server-rendered metadata and shares one full-stack repository; matches the requested stack.
- Client-only SPA: rejected because public share previews and per-post metadata are central requirements.
- Separate custom backend: rejected because Supabase already provides the selected auth and PostgreSQL services.

## File Structure

- `src/app/**`: routes, layout, OAuth callback, and post metadata.
- `src/components/feed/**`, `src/components/post/**`, `src/components/editor/**`: focused display and interaction components.
- `src/lib/supabase/**`, `src/lib/**`: Supabase clients, data contracts, and text/date helpers.
- `supabase/migrations/**`: additive profile trigger, policies, bookmark storage, and bucket setup.
- `tests/**`: focused utility and behavior tests.

## Tasks

### Task 1: Scaffold and baseline

- Initialize the Next.js TypeScript App Router app in `src/` with Tailwind and install dependencies.
- Add environment example, app shell, base styles, lint/typecheck/test scripts, and utility tests for slug, excerpt, and reading time.
- Verify test, lint, and production build before feature work.

### Task 2: Supabase contract and auth

- Add typed row shapes matching the supplied tables, browser and server clients, middleware/session refresh, and `/auth/callback`.
- Add Google OAuth login and callback handling; redirect non-admin users away from `/write`.
- Add an additive SQL migration for profile creation on first OAuth login, admin draft access/update/delete, public like counts, and public `posted_image` reads with admin-only writes. Include the missing bookmarks table with owner-only RLS.
- Verify client/server modules typecheck and unauthenticated access cannot enter the editor.

### Task 3: Feed and reader

- Implement server-rendered published feed, `Semua | Karya | Yapping` filters, distinct article/yapping cards, safe Markdown, like/comment/share/bookmark/report actions, and empty/error/loading states.
- Implement `/post/[slug]`, `generateMetadata()`, reading progress, comments, and responsive reader actions.
- Verify filter behavior, metadata generation, and safe rendering in focused tests/build.

### Task 4: Admin editor and image upload

- Implement `/write` with article/yapping modes, write/preview tabs, draft/publish, edit by `?edit=[id]`, delete confirmation, and character/read-time behavior.
- Upload banners to `posted_image`; preserve draft contents when upload fails.
- Verify admin gating, slug/status mapping, upload path, and form validation.

### Task 5: Delivery verification

- Run the full test, lint, and production build gates.
- Start the app and click through public feed, filter, reader, login, and editor states where credentials permit; check desktop/mobile layout and browser errors.
- Report external Supabase dashboard setup still required, if any.