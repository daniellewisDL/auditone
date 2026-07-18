# auditOne

**Open-source internal audit management** — the full audit lifecycle in one self-hosted app, designed around the [IIA Global Internal Audit Standards (2024)](https://www.theiia.org/en/standards/2024-standards/global-internal-audit-standards/).

Built for 10–20 person internal audit teams; scales beyond.

## Modules

| Module | What it does | IIA 2024 Standards |
|---|---|---|
| **Audit Universe** | Division → process → entity hierarchy with profiles and business context | 9.1 |
| **Risk Assessment** | Weighted factor scoring on configurable scales, frozen period history, KRIs with thresholds | 9.1, 9.4 |
| **Dynamic Planning** | Risk-driven annual plan, snapshot-on-approval versioning with amendment diffs, capacity/allocation | 9.4, 10.2 |
| **Engagements** | Phases, scope docs, risk & control matrix, template-driven work programs, workpapers with evidence, preparer/reviewer sign-off | 13.2–13.6, 14.6, 12.3 |
| **Data Workbench** | CSV/Excel upload → parquet, automatic profiling, sandboxed DuckDB SQL, saved rerunnable tests linked into workpapers | 14.1, 10.3 |
| **Issues** | Condition/criteria/cause/effect findings, guarded lifecycle to verified closure, risk acceptance, aging | 14.2–14.5, 11.5, 15.2 |
| **Auditee Portal** | Hard-walled portal for issue owners: respond, upload evidence, request extensions, view issued reports | 15.2, 5.2 |
| **Reports** | Block-based builder with auto-pulled snapshots, AI-drafted sections, versioned sign-off, branded PDF + editable Word | 15.1, 11.3, 11.4 |

Conformance is visible in-product: screens carry "IIA Std x.y" badges linking to the Standards. See [docs/conformance.md](docs/conformance.md).

## Gen AI (bring your own key)

Configure Anthropic, OpenAI, Azure OpenAI, or local Ollama in **Settings → AI** to enable AI-drafted executive summaries and finding narratives — always presented as drafts for auditor review. Keys are AES-256-GCM encrypted at rest. Every prompt lives in [`src/server/ai/prompts`](src/server/ai/prompts/index.ts) so the AI surface is auditable. Without a key, AI features simply stay hidden.

## Self-hosting (Docker)

```bash
cp .env.example .env       # set APP_ENCRYPTION_KEY + BETTER_AUTH_SECRET
docker compose -f docker/docker-compose.yml up -d
```

Open http://localhost:3000 — first boot shows `/setup` to create the admin account. No default credentials are shipped. Data lives in the `pgdata` and `appdata` volumes.

## Local development

```bash
pnpm install
# Postgres: docker compose -f docker/docker-compose.yml up db
#   (or any Postgres; set DATABASE_URL in .env)
pnpm db:migrate
pnpm dev
```

Optional demo data — the fictional **Meridian Manufacturing** universe (24 entities, finalized 2026 risk assessment, approved plan with an amendment, engagements in three stages, issues across the lifecycle):

```bash
pnpm db:seed
# manager@ / auditor@ / auditee@meridian.example — password: auditone-demo-123
```

Other scripts: `pnpm typecheck` · `pnpm test` · `pnpm db:generate` (new migration) · `pnpm db:reset` (dev only).

## Architecture notes

- **Next.js App Router monolith**, TypeScript end-to-end; reads via server components (`modules/*/queries.ts`), mutations via zod-validated server actions; route handlers only for auth, files, DuckDB, and exports.
- **Authorization** is enforced server-side through one `authorize()` gate and a config-as-code permissions matrix ([`src/lib/permissions.ts`](src/lib/permissions.ts)). Auditee portal isolation is architectural: separate route group + [`portal-queries.ts`](src/modules/issues/portal-queries.ts) that always filter by owner.
- **Drizzle ORM** with plain SQL migrations checked into [`drizzle/`](drizzle) — review exactly what runs against your database.
- **DuckDB sandbox**: each query runs in a fresh in-memory instance; datasets are materialized, then external file access is disabled before user SQL executes.
- **Versioning by snapshot**: plan approvals and report sign-offs row-copy state into immutable versions; diffs are computed at read time; "overdue" and similar states are always derived, never stored.

## Roadmap

SSO (OIDC/SAML), rich-text editing, scheduled continuous-monitoring tests feeding KRIs, MCP server/client integration for AI agents with human sign-off gates, Postgres RLS as defense-in-depth.

## License

Apache-2.0.
