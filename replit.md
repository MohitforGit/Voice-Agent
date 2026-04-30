# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## Artifacts

- **voice-agents** (`artifacts/voice-agents`, served at `/`) — A friendly, non-technical control room for AI voice agents. Frontend-only React + Vite app using localStorage for persistence. Features: dashboard, agent management + creation wizard with voice picker, campaigns with multi-step wizard and CSV-style contact upload, unified call history with transcript drawers, phone numbers, knowledge base, recharts analytics, and workspace settings. Uses framer-motion, wouter, sonner, and the shadcn-style components in `src/components/ui`. Data shapes in `src/types.ts`, storage wrapper + seed data in `src/lib/storage.ts`, react-query hooks in `src/hooks/use-data.ts`. Light + dark mode with a warm terracotta/sand palette.
