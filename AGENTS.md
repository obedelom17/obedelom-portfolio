<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Interface copy (FR/EN dictionary), skills and contact details live in `src/lib/content.ts`; public components never hard-code copy. Why: one place to edit, both languages stay in sync.
- Projects, internships and certifications live in Cloud tables, read through `getPortfolio` / `usePortfolio()` and mapped by `src/lib/portfolio.types.ts`; never add static copies. Why: the owner edits them in `/admin`.
- `/admin` (under `_authenticated/`) is French-only and writes those tables from the browser under admin-only RLS (`has_role`); anything needing the service role (image upload, contact messages) is a server function that calls `assertAdmin` first. Why: the route guard protects only the page.
- Admin-uploaded images go to the private `portfolio` bucket and are served by `/api/public/media/$`; field definitions for the admin forms are in `src/components/admin/entities.ts`. Why: public buckets are blocked, and one editor serves all three tables.
- Images and the CV are Lovable CDN assets under `src/assets/portfolio/*.asset.json`, resolved by file name through `asset()` in `src/lib/portfolio-assets.ts`. Why: keeps binaries out of the repo.
- There is one theme, light paper, defined on `:root`; no dark theme or theme switch. Use semantic tokens only. Why: the owner removed the dark theme.
- Fonts are the `--font-display`, `--font-accent`, `--font-sans` and `--font-mono` tokens in `src/styles.css`; never use `overflow-wrap:anywhere` or `break-all` on public text, size it fluidly (vw) instead. Why: the owner refuses mid-word breaks.
- All audio goes through `src/lib/sound.ts` (`play()`, `setSoundEnabled()`); it is opt-in and remembered in localStorage. Why: browsers block audio before a gesture.
- Motion uses `motion/react` and Lenis; every effect must respect `prefers-reduced-motion` and stay inside `useEffect` for browser APIs. Why: SSR on Workers and accessibility.
- Contact messages are validated by `src/lib/contact.schema.ts` and stored by `submitContact` (server function) in `contact_submissions`; the browser never writes that table. Why: visitors must not read or alter messages.
