# Netrace Frontend

React 19 + Vite + Tailwind CSS v4 UI for [Netrace](../README.md). Plain JavaScript, no TypeScript.

## Development

```bash
npm install
npm run dev
```

Runs on `http://localhost:5173` and proxies `/api/*` to the backend on `http://localhost:8080`, so start the backend too.

## Build and lint

```bash
npm run build
npm run lint
```

## Layout

- `src/pages/` — `AnalyzerPage` (one URL) and `ComparePage` (2–5 URLs)
- `src/components/` — shared primitives, `Lanes` (chart geometry), and `analyze/` / `compare/` views
- `src/lib/trace.js` — normalizes both API shapes, axis scaling, formatting
- `src/services/` — `fetch` wrappers for `/api/analyze` and `/api/compare`
- `src/index.css` — Tailwind `@theme` design tokens

See [docs/frontend-handoff.md](../docs/frontend-handoff.md) for the full reference: API fields, components, tokens and known gaps.
