# AGENTS.md

## Project Overview

GrowthNestt Workspace is a TanStack Start application deployed on Netlify. It combines a branded React workspace with Netlify Identity, Netlify Database, Netlify Blobs, Netlify Functions, and Netlify AI Gateway.

## Architecture

- `src/components/Workspace.tsx` contains the authenticated application shell and feature views.
- `src/lib/identity-context.tsx` manages browser Identity state and first-deploy administrator initialization.
- `src/lib/types.ts` defines shared frontend workspace records.
- `src/routes/__root.tsx` owns metadata, global styles, and the Identity provider.
- `db/schema.ts` is the source of truth for the managed Postgres schema.
- `db/index.ts` exports the Drizzle client using the Netlify Database adapter.
- `netlify/database/migrations/` contains deploy-time migrations and must change with every schema change.
- `netlify/functions/workspace.mts` is the role-aware CRUD and snapshot API.
- `netlify/functions/events.mts` provides authorized long-poll updates for live synchronization.
- `netlify/functions/documents.mts` and `document.mts` store and serve private files through Netlify Blobs.
- `netlify/functions/assistant.mts` sends current workspace context through Netlify AI Gateway.
- `netlify/functions/identity.mts` restricts registration and assigns server-controlled roles.

## Coding Conventions

- Use TypeScript and ESM throughout.
- Use PascalCase for components, camelCase for functions and values, and snake_case for SQL column names.
- Keep role checks on the server even when controls are hidden in the UI.
- Record meaningful mutations in the `activity` table so other sessions refresh immediately.
- Store structured application records in Netlify Database and binary documents in Netlify Blobs.
- Preserve the GrowthNestt brand tokens in `src/styles.css`: burgundy, gold, warm paper, Space Grotesk, and Inter.
- Keep pages responsive and maintain the existing compact SaaS information density.

## Database Changes

Install and use the beta Drizzle line required by Netlify Database. After editing `db/schema.ts`, generate a descriptive migration in `netlify/database/migrations` with `drizzle-kit generate --name <imperative_name>`.

## Authentication Decisions

There is no signup route. The first administrator login initializes the empty Identity tenant, while subsequent users are auto-confirmed through the server-only Identity admin API. Identity event handlers deny unprovisioned public signup attempts and normalize roles into `app_metadata.roles`.

## Validation

The platform build pipeline performs installation and validation. Do not commit generated build output. Authentication behavior must be verified on a deployed Netlify URL because Identity does not run fully in local development.
