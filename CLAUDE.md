# Briefly — Claude Code Instructions

## Session Startup

- Always read `/Users/filipozbolt/Projects/briefly/SPECFLOW.md` at the start of every new session to get full project context.

## Communication

- Communicate in Croatian unless the user switches to English.
- Be concise — no unnecessary explanations or summaries.

## Tech Stack

- Frontend: React Native (Expo), TypeScript — in `briefly-frontend/`
- Backend: Node.js (NestJS), TypeScript — in `briefly-backend/`
- Database: SQLite (mobile cache + production server)
- TypeScript strict mode enabled
- Environments: local, stage and production

## Code Conventions

- Business logic out of UI components — screens orchestrate, components render, hooks/services contain logic
- Small focused files
- React.memo on widget components
- Typed navigation props (no `any`)
- ErrorBoundary at root

## Security

- NEVER put passwords, API keys, tokens, secrets, or any sensitive data in CLAUDE.md, SPECFLOW.md, or context.md.
- These files are committed to a public repo — treat them as public-facing.
- Secrets go in `.env` files only (which are gitignored).

## Git Operations

- Freely commit, push, pull, branch, merge on `dev` and feature branches — no confirmation needed.
- NEVER push to `prod` or `stage` branches without explicit user confirmation.
- NEVER force-push to any shared branch without explicit user confirmation.
- Default working branch: `dev`.

## Project Structure

- `SPECFLOW.md` — source of truth for roadmap, decisions, and work log - update after each big decision or done task
- `context.md` — full product specification
- Update SPECFLOW.md incrementally as decisions are made and work is completed

## Monthly Check (first session each month)

- On the first session of each month, do a quick web search for native automatic model routing in Claude Code (e.g. auto model selection based on task complexity, smart routing between Haiku/Sonnet/Opus).
- If a new feature exists, inform the user and help configure it.
- Currently using `opusplan` as the best available alternative.
