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

- **voice-agents** (`artifacts/voice-agents`, served at `/`) — AI voice agents management platform (VocalHQ). React + Vite frontend. Features: dashboard, agent management + creation wizard (voice picker, language selector), campaigns, call history, phone numbers, analytics, settings. localStorage persistence for agents/campaigns/calls. Real voice call test panel using OpenAI gpt-audio + AudioWorklet streaming.

## Backend API (`artifacts/api-server`, served at `/api`)

Express server with PostgreSQL via Drizzle ORM.

### Routes

- `GET/POST /api/health` — health check
- `POST /api/voice-agents/:agentId/conversations` — create a voice conversation
- `POST /api/voice-agents/:agentId/conversations/:id/voice-messages` — stream voice response (SSE); accepts `audio` (base64), `systemPrompt`, `voiceId`, `language`, `knowledgeCollectionIds`
- `GET /api/knowledge/collections` — list knowledge collections with documents
- `POST /api/knowledge/collections` — create collection
- `DELETE /api/knowledge/collections/:id` — delete collection + all documents
- `POST /api/knowledge/collections/:id/documents` — upload document (title + content text); auto-chunks and embeds using `text-embedding-3-small`
- `DELETE /api/knowledge/documents/:id` — delete document + chunks

### Database Tables

- `conversations` — voice agent conversations
- `messages` — per-turn transcript (role: user/assistant)
- `knowledge_collections` — named document groups
- `knowledge_documents` — individual uploaded documents
- `knowledge_chunks` — text chunks with embedding vectors (JSON array, `text-embedding-3-small`, 1536-dim)

### RAG Pipeline

1. User audio received → transcribed via Whisper (`speechToText`)
2. Transcript embedded → cosine similarity against agent's knowledge chunks in JS
3. Top-5 chunks injected into system prompt as `Relevant knowledge: [...]`
4. `gpt-audio` generates streaming PCM16 audio response
5. SSE events: `user_transcript`, `transcript`, `audio`, `done`

### Language Support

Agents support: English, Hindi (हिंदी), Telugu (తెలుగు), Marathi (मराठी), Spanish, French, German. Language is enforced via a system prompt instruction, ensuring the agent never code-switches.

## Libraries

- `lib/db` — Drizzle ORM schema + client (`@workspace/db`)
- `lib/api-zod` — Zod schemas generated from OpenAPI spec (`@workspace/api-zod`)
- `lib/integrations-openai-ai-server` — OpenAI audio helpers: `voiceChatStream`, `speechToText`, `textToSpeech`, OpenAI client (`@workspace/integrations-openai-ai-server`)
- `lib/integrations-openai-ai-react` — React hooks: `useVoiceStream`, `useVoiceRecorder`, `useAudioPlayback` (`@workspace/integrations-openai-ai-react`)

## Important Notes

- `lib/api-zod/src/index.ts` MUST only export `./generated/api` — orval overwrites it with stale exports on codegen, always fix after running codegen
- Audio worklet (`audio-playback-worklet.js`) must be in `artifacts/voice-agents/public/` — copied from `lib/integrations-openai-ai-react/src/audio/`
- Express body limit is 50MB (for base64 audio payloads)
- Knowledge embeddings stored as JSON arrays in `knowledge_chunks.embedding` column
