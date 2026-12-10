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
- Public content (services, barbers, contact, opening hours) comes from the database via getSiteContent, loaded once in the root route; read it with useSiteContent — one source for all pages.
- Shared marketing sections live in src/components/site/sections.tsx and are reused by the homepage and the dedicated pages.
- Header/Footer render in __root.tsx except under /nadzorna-plosca, which has its own dashboard shell.
- Bookings are created only through the create_booking database function called from the createBooking server function — it holds the overlap, working-hours and duplicate checks.
- Dashboard tabs live in src/components/dashboard and query the database from the browser so row-level security decides what each role sees; account creation/deactivation goes through src/lib/staff.functions.ts.
- First admins are granted via the private admin_invites table on e-mail confirmation — no public signup ever gets a role automatically.
- app_settings rows are private unless their key is listed in the two SELECT policies (currently contact, opening_hours); add a new public key to both policies — keeps future settings from leaking by default.
