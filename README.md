# Velora

A responsive sales dashboard for deals, revenue targets and follow-ups. Built with Next.js, TypeScript, Motion, Recharts and Supabase.

## Workspaces

- **Public demo** starts with fictional records. Changes stay in this browser’s local storage and survive sign-in and sign-out. The demo never uploads records to your account.
- **Cloud account** starts empty. Sign in with an existing email and password or create an account, confirm the email and return to sign in. Email delivery depends on the project's Auth settings.
- **Sync** saves changes immediately, checks for updates on focus and polls every 15 seconds while the workspace is visible and no editor is open. If another device saves first, download your draft before reloading. The database limits each workspace to 1.5 MB of JSON. Closing the page before a save finishes can lose edits.

Click a record to edit or delete it. Use Ctrl+K or Cmd+K to search. Reports count won sales and compare adjacent periods. Targets scale with the period. Export CSV from Deals to download filtered records or from Settings to download all deals.

## Development

Use Node.js 24 and run `npm ci`, then `npm run dev`. Visit http://localhost:3000. No credentials are required for demo mode.

For cloud features, use a Supabase project with email/password Auth and confirmation enabled. Apply the migration in `supabase/migrations`. Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in `.env.local` and in the deployment’s server environment. Configure the Auth site URL, redirect allowlist and SMTP delivery for your own installation. The route uses user sessions and row-level security. Never supply an administrative key.

Run `npm test` for unit tests. Set `VELORA_TEST_URL` to the origin of a running instance to include the API integration test. Run `npm run build` and `npm run typecheck` before deployment. Use a Next.js server or Vercel to serve the account API.

Company marks are provided by Simple Icons and belong to their respective owners.
