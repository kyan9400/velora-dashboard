# Velora

A responsive sales workspace for tracking opportunities, won revenue and dated tasks. Built with Next.js, TypeScript, Tailwind CSS, Motion and Recharts.

## Local development

Use Node.js 24 and run `npm ci`, then `npm run dev`. Visit http://localhost:3000.

Run `npm test` for date, revenue and CSV tests, `npm run typecheck` for TypeScript, and `npm run build` for a static export in `out/`.

## Using the workspace

The first visit creates fictional sales and tasks. Company names and marks illustrate sample records only. Use Settings to clear them. Data stays in local storage for this browser and origin. Clearing site data removes it. There is no account, cloud sync or server-side database.

Click a record to edit or delete it. Use Ctrl+K or Cmd+K to search. Reports count only won deals as revenue and compare adjacent periods. The 90-day chart groups three days per point. Targets scale with the selected period. Export CSV from Deals to download filtered records or from Settings to download all deals.

Company marks are provided by Simple Icons and belong to their respective owners.
