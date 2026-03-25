# SPECFLOW — Briefly Development Guide

> Based on [SpecFlow by SpecStory](https://github.com/specstoryai/specflow) methodology.
> This file is the source of truth for all AI-assisted development sessions.
> **Read this file at the start of every session. Update it incrementally as decisions are made and work is completed.**

---

## 1. Intent Capture

### What is Briefly?
A personalized daily digest mobile app that aggregates news, facts, quotes, insights, utilities, and other relevant information from multiple sources into a single 5-minute morning read.

### Why does it matter?
Users currently check 5+ apps every morning (news, email, social, finance, weather). Briefly consolidates this into one intelligent, personalized digest — saving time and reducing information overload.

### Target Users
Professionals aged 25-45 who want to stay informed without endless scrolling. They value efficiency, personalization, and curated content over raw feeds.

### Success Metrics
- **DAU** (Daily Active Users) — primary growth metric
- **Digest completion rate** — are users reading the full digest?
- **Time-to-read** — are we hitting the 5-minute target?
- **Retention D7/D30** — are users coming back?
- **Items saved per user** — engagement depth signal
- **Push open rate** — notification relevance

### Tech Stack
- **Frontend**: React Native (Expo), TypeScript
- **Backend**: Node.js (NestJS), TypeScript
- **Database**: SQLite (both local mobile cache and production server)
- **Repos**: `fozbolt/briefly-frontend`, `fozbolt/briefly-backend`

---

## 2. Architectural Constraints

These are cross-cutting rules that apply to EVERY phase and EVERY task. Check against this list before merging significant work.

### Content Architecture
- **Shared content first**: ingest once → normalize → dedup → enrich → summarize → reuse across users
- **Private processing**: per-user only where required (integrations, portfolio, preferences)
- **Cost model**: NEVER `users × categories × LLM calls`. ALWAYS `shared processing + private modules + light personalization`

### Data & Sync
- Categories, favorites, and reading stats must sync with backend whenever user has internet
- Offline-first: previously cached digest and settings available without internet
- Local cache supports invalidation rules, stale/fresh state, offline fallback, sync conflict handling

### Security & Privacy
- GDPR compliant analytics with pseudonymous IDs
- Sensitive tokens encrypted at rest, never in SQLite
- iOS Keychain / Android Keystore for secrets
- Multi-tenant isolation — strict separation of user data
- No raw IP addresses stored beyond operational necessity
- No raw email/article bodies in analytics

### Scaling
- Horizontally scalable background jobs
- Predictable infrastructure cost at scale
- Aggressive caching where safe
- Rate limiting and abuse detection on all endpoints

### Design System
- Use provided wireframes for major screens
- Missing screens implemented using the same design system (colors, fonts, spacing, components)
- Reusable UI primitives: buttons, inputs, cards, chips, toggles, modal shells, section headers
- Centralized theme system with dark mode support

### Code Quality
- Business logic out of UI components (screens orchestrate, components render, hooks/services contain logic)
- TypeScript strict mode
- Small focused files
- React.memo on widgets, ErrorBoundary at root
- Typed navigation props throughout

---

## 3. Roadmap

Derived from `context.md` specification sections 1-10. Status updated incrementally.

| Phase | Description | Spec Ref | Status |
|-------|-------------|----------|--------|
| **P1: Onboarding** | Interest Discovery, Integrations, Market/Portfolio, Personalize Growth, Quotes/Facts | Spec 5.1-5.4 | Done |
| **P2: Auth & Registration** | Email login, account creation, login screen (Design B), sign-in banner on onboarding | Spec 5.5 | Done |
| **P3: Post-registration Setup** | Notification Schedule, Feed Preferences, Utility/Social, OAuth flows, Setup Complete | Spec 5.6-5.10 | Partially done |
| **P4: Home & Digest UI** | Widget-based landing page, dynamic greeting, widget reordering, settings page | Spec 4, 9, 10 | Partially done |
| **P5: Content Pipeline** | Shared content ingestion, normalization, dedup, enrichment, summarization | Spec 4, 8 | Backend partially done |
| **P6: Integrations** | Calendar, Email (Gmail/Outlook), LinkedIn, Slack, OAuth authorization flows | Spec 4 (Productivity/Social) | Stubs only |
| **P7: AI/LLM** | Deep news synthesis, relevance scoring, curiosity engine, Bri AI chat, time-to-read | Spec 6 | Basic chat done |
| **P8: Analytics & Scalability** | Event tracking, GDPR, rate limiting, retention, bounded buffers, backoff | Spec 7 | Done |
| **P9: Push & Scheduling** | Background jobs (BullMQ/Redis or equivalent), push notifications, digest scheduling | Spec 2 (background jobs) | Not started |
| **P10: Polish & Launch** | Offline-first hardening, error/loading/empty/retry states, accessibility, responsive | Spec 10 | Partial |

### Digest Modules Checklist (from Spec 4)

| Module | Category | Status |
|--------|----------|--------|
| World News | News & Knowledge | Widget done, backend partial |
| Deep Knowledge | News & Knowledge | Widget done, coming soon |
| Book Recommendations | News & Knowledge | Widget done, coming soon |
| Micro Learning Nuggets | News & Knowledge | Coming soon |
| Random Fact | News & Knowledge | Widget done |
| Quote | News & Knowledge | Widget done |
| 3 Things You Must Know Today | News & Knowledge | Widget done |
| Crypto & Finance | Finance | Widget done, backend done |
| Portfolio Tracker | Finance | Widget done, backend done |
| Crypto Prices / Live Feed | Finance | Coming soon |
| Price Alerts | Finance | Coming soon |
| Calendar Summaries | Productivity | Coming soon |
| Upcoming Tasks | Productivity | Widget done, coming soon |
| Task Aggregator | Productivity | Coming soon |
| Smart Email Summaries | Productivity | Widget done, coming soon |
| Top Social Mentions | Social | Widget done, coming soon |
| LinkedIn Connections | Social | OAuth stub only |
| LinkedIn Newsletter Sync | Social | Coming soon |
| Weather & Commute | Utilities | Backend done, widget partial |
| Curiosity Engine | Discovery | Coming soon |
| Recommended Just for You | Discovery | Widget done, coming soon |
| Daily Briefing Audio | Audio/AI | Coming soon |
| Listen Mode | Audio/AI | Screen exists, coming soon |
| Bri AI Assistant | Audio/AI | Basic chat done |

---

## 4. Decisions Log

Key technical decisions with rationale. Updated incrementally when decisions are made.

| Date | Decision | Rationale |
|------|----------|-----------|
| 2026-03 | SQLite for production (not MariaDB) | Same environment dev/prod, simpler ops, sufficient for 10k users |
| 2026-03 | No RabbitMQ/Redis queues | In-memory buffer sufficient for current scale (10k users). Revisit at 100k+ |
| 2026-03 | Metro config shim for expo-notifications | NativeEventEmitter crashes synchronously during module evaluation — can't catch with try/catch or dynamic import |
| 2026-03 | Pseudonymous analytics (no real user IDs) | GDPR compliance, no PII in analytics pipeline |
| 2026-03 | Login screen always-dark theme (Design B) | Forced dark (#0F172A) with gradient hero, independent of system theme |
| 2026-03 | Interest selection: tap to focus, double-tap to deselect | Prevents accidental deselection when switching between interests |
| 2026-03 | Rate limit: 20 req/min global, 5 req/min analytics | News app has low interaction frequency — aggressive limits are fine |
| 2026-03 | 90-day analytics retention with batched cleanup | Balance between data value and storage growth. Cleanup in 5k batches to avoid SQLite locks |
| 2026-03 | React.memo on all widgets | 14 widget components re-render on any parent state change. Memo prevents unnecessary renders |
| 2026-03 | ErrorBoundary at AppNavigator root | Catches screen crashes and shows fallback UI instead of white screen |
| 2026-03 | Typed navigation props (no `any`) | 19 screens had `navigation: any`. Typed with NativeStackScreenProps for compile-time safety |

---

## 5. Work Log

Chronological record of significant work completed. Updated incrementally after each block of work.

### 2026-03-24

**Analytics Pipeline (P8 — completed)**
- Implemented full analytics tracking: frontend service + backend ingestion + SQLite storage
- Added rate limiting (@nestjs/throttler): 20 req/min global, 5 req/min analytics
- Bounded buffer (50k server, 1k client) with backpressure
- Exponential backoff with jitter on both frontend and backend
- Chunked INSERT (500 per statement) for SQLite write throughput
- 90-day retention with AnalyticsCleanupService (6h interval, 5k batch deletes)
- Body size limit (1MB), ISO8601 timestamp validation, 4KB properties limit
- 5-second shutdown timeout for graceful drain
- Frontend deduplication via event fingerprint
- Rate limit toast notification (Toast.tsx component, once per backoff cycle)
- Database indexes on receivedAt and clientTimestamp

**Non-feature Improvements**
- React.memo on all 14 widget components
- ErrorBoundary component with dark mode support, integrated into AppNavigator
- Typed navigation props across all 19 screens (removed all `navigation: any`)

**Bug Fixes**
- Login screen redesign (Design B: split diagonal, always-dark)
- InterestsDiscovery sign-in banner (Design E) with palette-based dark mode colors
- Interest selection UX: focus vs select separation (top-level and branch)
- NativeEventEmitter crash: Metro config shim for expo-notifications
- LinkedIn OAuth: error handling for native module unavailability

---

## 6. Principles

From [SpecFlow methodology](https://github.com/specstoryai/specflow) — rules for every AI session.

1. **Read SPECFLOW.md first** — At the start of every session, read this file for full context. Never work without it.
2. **Planning before prompting** — Understand the task, check the roadmap, verify against architectural constraints before writing code.
3. **Intent alignment** — Everything traces back to `context.md` spec. If work doesn't serve the product intent, question it.
4. **Context preservation** — Update this file incrementally as decisions are made and work is completed. Don't wait for "end of session."
5. **Progressive elaboration** — Details emerge gradually. Don't over-design upfront. Implement the simplest thing that works, then refine.
6. **Check constraints** — Before merging significant work, verify it against Section 2 (Architectural Constraints).
7. **Decisions are permanent until explicitly changed** — Record every non-trivial technical decision in the Decisions Log with rationale.
8. **Shared content first** — Always prefer shared processing over per-user duplication. This is the #1 cost control principle.
