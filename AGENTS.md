# TIDE Engineering Rules

1. Never calculate financial signals inside React components.
2. Never fabricate live financial values.
3. All external observations must retain source and timestamp.
4. Every composite score must be explainable.
5. Every score contribution must be reproducible.
6. Never expose server secrets to the browser.
7. Supabase service-role credentials are server-only.
8. Preserve historical observations.
9. Preserve release and availability dates to prevent look-ahead bias.
10. Financial calculations require tests.
11. Never execute financial transactions.
12. Never silently replace unavailable data with fake values.
13. Clearly identify stale data.
14. Favor readability over information density.
15. Keep provider-specific API logic out of UI components.
16. Prefer official and public economic sources where possible.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
