FIRST PROMPT You are an full-stack AI engineer with proficiency in security tasked with building a **personalized daily digest mobile app** called "Briefly" (also known as PEKA / PKA / Daily Digest). The app should be secure, performant, scalable, and production-minded. The main goal is for the user to **digest news, facts, quotes, insights, utilities, and other relevant information from multiple sources** rather than check 5 different apps in the morning.

IMPORTANT: Treat this prompt as the full product and engineering specification. Do not try to implement the entire app in one pass. First produce a phased implementation plan, architecture decisions, risks, and open questions, then proceed module by module. Phase order is described on section 22. "Phased Implementation Flow".

- Before generating implementation code, first design the:
  - system architecture
  - security model
  - authentication model
  - database schema
  - background job architecture
  - API boundaries
  - multi-tenant isolation model
  - cost/scaling model
- Explicitly call out:
  - assumptions
  - risks
  - privacy implications
  - security controls
  - scaling tradeoffs
  - cost tradeoffs
- Only after the architecture is defined should implementation scaffolding be generated.

## App Requirements

1. **Frontend**: React Native using Expo
   - Handles UI, state management, local interaction, and local cache usage.
   - Mobile-only interface (digest can only be delivered and consumed through the app and mobile push notifications).
   - Dynamic greeting: show "Good morning [user name]", "Good afternoon [user name]", or "Good evening [user name]" depending on local device time.
   - Local cache updates every time the app is opened and pulls fresh data from backend.
   - User language is detected by device locale first, and IP/location only as a fallback on the backend; raw IP addresses must not be stored longer than operationally necessary.
   - Settings popup/page must allow users to:
     - select how many items they want from each category
     - reorder widgets on the landing page
     - configure digest frequency / push schedule
   - Favorites: users can save items (news, facts, quotes, summaries, insights, audio briefings, etc.) per category.
   - Landing page shows digest immediately for returning users whose onboarding/setup is complete.
   - Widgets/Categories that need AI-agent functionality not yet implemented must be labeled **"Coming soon"** and disabled from selecting.
   - Not all provided wireframes include all intermediate states; implement missing popups, modals, permission prompts, loading states, and OAuth screens while preserving the same design system.
   - Different wireframes show different bottom tab layouts, but the **correct bottom tab navigation is the 4-tab layout**:
     - Insights
     - Saved
     - Home
     - Listen / Bri
   - In the bottom tab bar, **Home must be in the middle and blue**.
   - Use secure platform storage for sensitive local data:
     - iOS Keychain
     - Android Keystore / SecureStore
   - Never store raw OAuth tokens or provider secrets in SQLite.
   - Local cache must support:
     - invalidation rules
     - stale/fresh state handling
     - offline-safe fallbacks
     - sync conflict handling
   - Keep the local app usable offline using previously cached digest content and settings, without exposing sensitive secrets locally.

2. **Backend**: Node.js (Nest.js)
   - Handles database, authentication, API aggregation, integrations, digest generation, analytics ingestion, and business logic.
   - Backend is hosted (not on the mobile device).
   - Responsible for syncing user settings, favorites, and digest content with the mobile app.
   - Responsible for scheduled digest jobs and push notification timing.
   - Must enforce:
     - strict authorization
     - tenant isolation
     - input validation
     - output validation where relevant
     - request rate limiting
     - abuse detection
     - secure defaults
     - idempotent processing for scheduled jobs
   - Must use a background job system for:
     - digest generation
     - content ingestion
     - integration synchronization
     - scheduled push delivery
     - retries
     - dead-letter handling
     - job deduplication
   - Background processing should use:
     - BullMQ
     - Redis-backed queues
     - AWS SQS
     - or an equivalent production-ready queue system

3. **Database**
   - Use **SQLite for local mobile cache**.
   - Use **cloud database (PostgreSQL or MariaDB)** for persistent storage.
   - Store:
     - user profile
     - onboarding progress
     - widget configuration
     - category preferences
     - favorites
     - digest history
     - integrations
     - analytics events
   - Synchronize favorites, settings, and relevant digest data between cloud and local cache whenever the user has internet.
   - Offline-first approach: previously cached digest and settings should still be available without internet.
   - Additional schema separation must clearly distinguish:
     - shared public content
     - user-configured shared content
     - private user content
   - Add or support entities/tables such as:
     - content_sources
     - content_items
     - content_clusters
     - content_summaries
     - content_tags
     - user_preferences
     - user_digest_configs
     - user_digest_runs
     - user_saved_items
     - user_private_integrations
     - user_private_content_cache
   - Shared content and private user data must remain strictly separated.
   - Define retention rules for:
     - digest history
     - analytics events
     - logs
     - AI conversation history
     - cached integration data
   - Sensitive integration tokens must be encrypted at rest and never stored in plain text.

4. **Digest Features**
   - The digest is modular and built from configurable content blocks shown across the wireframes.
   - Core digest modules / configurable categories include:

   **News & Knowledge**
   - World News
   - Deep Knowledge
   - Book Recommendations
   - Micro Learning Nuggets
   - Random Fact
   - Quote
   - "3 Things You Must Know Today"

   **Finance**
   - Crypto & Finance
   - Portfolio Tracker
   - Crypto Prices
   - Live Feed
   - Price Alerts

   **Productivity**
   - Calendar Summaries
   - Upcoming Tasks
   - Task Aggregator
   - Smart Email Summaries

   **Social**
   - Top Social Mentions
   - LinkedIn Connections
   - LinkedIn Newsletter Sync

   **Utilities**
   - Weather & Commute

   **Discovery**
   - Curiosity Engine Suggestions
   - Recommended Just for You

   **Audio / AI**
   - Daily Briefing Audio
   - Listen Mode
   - Bri AI assistant

   - Each relevant category/module should allow the user to choose:
     - whether they want it
     - and, where applicable, how many items they want shown (1-10 or an appropriate module-specific control)
   - Users can add custom categories and custom sources where supported.
   - Users can configure multiple email digest sources (for example Gmail, Outlook, and others if supported).
   - Weather forecast must be calculated using licensed APIs or approved providers; if multiple sources are combined, normalize units and define deterministic aggregation logic.
   - Push notifications are configurable **up to 5x/day** or at whatever schedule the user chooses within that limit.
   - If the user does not rely on scheduled digest timing, data should still refresh whenever they enter the app.
   - For modules backed by public or semi-public content, prefer a shared-content-first architecture:
     - ingest once
     - normalize once
     - deduplicate once
     - enrich once
     - summarize once
     - reuse across users
   - Do not regenerate identical summaries per user when the underlying shared content is the same.

5. **User Onboarding and Login Flow**
   There are **two entry paths**: **new user onboarding** and **existing user login**.

   **Existing user path**
   - Existing users can open a dedicated login screen.
   - Login options include:
     - Continue with Google
     - Continue with Apple
     - Continue with Email
   - After login:
     - if setup is complete -> go directly into the main app
     - if setup is incomplete -> resume the missing setup steps

   **New user path**
   - New users should begin with onboarding **before registration**.
   - The first onboarding screen is **Interests Discovery / Visual Discovery**.
   - A subtle popup/modal on this screen should allow returning users to sign in if they already have an account.

   **Pre-registration onboarding flow**
   - Step 1: Interests Discovery / Visual Discovery
     - user selects top-level interests
     - user can refine by subtopics, region, and local focus where relevant
   - Step 2: Connect Integrations
     - user selects tool-based digest modules and integrations such as Calendar Digest, Todo List Digest, Reminders Digest, Outlook, Slack, etc.
   - Step 3: Market & Portfolio Configuration
     - user selects tracked assets, portfolio items, crypto live feed, and price alerts
   - Step 4: Personalize Growth / Focus Areas
     - user selects learning and productivity areas such as Book Recommendations, Micro Learning Nuggets, Job Tips, and similar modules
   - Step 5: Registration / Create Account
     - user creates an account after finishing the initial onboarding selections

   **Post-registration setup flow**
   - Step 6: Notification Schedule
     - user chooses digest times and push frequency, up to 5 times per day
   - Step 7: Feed Preferences
     - user tailors digest density / item count / emphasis for key categories such as World News, Crypto & Finance, Deep Knowledge, etc.
   - Step 8: Utility & Social Settings
     - user configures social and productivity modules such as Twitter/X keywords, LinkedIn mentions, LinkedIn newsletter sync, calendar summaries, and task aggregation
   - Step 9: OAuth / Permission Flows
     - for selected integrations, show the required provider authorization screens and permission dialogs
   - Step 10: Setup Complete
     - show a completion screen and route the user into the dashboard/home experience

   - **Guest session will not be supported**.
   - Returning users should be able to bypass onboarding and sign in.

6. **AI / LLM Agent Tasks**
   - Deep news synthesis (open multiple relevant articles and summarize key insights).
   - Personal relevance scoring based on reading time, saved items, interactions, and usage signals inside the app.
   - Time-to-read indicator per digest item.
   - "3 things you must know today" mode.
   - Curiosity Engine: suggests topics based on interaction patterns and interest evolution.
   - Save and retrieve favorites per category.
   - AI assistant / Bri AI: answer questions about the user's digest, explain topics, summarize sections, and support follow-up questions.
   - Maintain a .md log where Claude records mistakes, corrections, and lessons learned so it avoids repeating them in future iterations of this project.
   - AI/LLM usage must follow privacy and cost rules:
     - use LLMs only where deterministic code, search, scoring, rules, embeddings, or cached enrichment are insufficient
     - do not use LLMs for simple filtering, sorting, deduplication, widget ordering, scheduling logic, or basic eligibility rules
     - do not train on private user data by default
     - redact or minimize sensitive content before sending prompts where possible
     - define AI conversation retention policy
     - prevent cross-user data leakage
     - maintain strict tenant isolation
   - Reserve LLM usage primarily for:
     - shared content summarization
     - cross-article synthesis
     - optional digest framing
     - AI assistant/chat responses
     - semantic labeling where deterministic methods are insufficient

7. **Analytics / Tracking**
   Track events with standardized schema:

   - app_open
   - digest_generated
   - digest_delivered
   - digest_viewed
   - digest_item_opened
   - item_read_time
   - item_saved
   - category_enabled
   - category_disabled
   - push_opened
   - curiosity_item_opened

   Event base fields:

   - event_name
   - user_id
   - timestamp
   - session_id
   - device_type
   - app_version
   - country

   Requirements:
   - all analytics must remain **GDPR compliant**
   - do not store raw personal content in analytics events
   - track only legal, product-relevant usage signals
   - use pseudonymous identifiers where appropriate
   - support consent management
   - support account deletion and data export
   - do not persist raw IP addresses beyond operational necessity
   - do not store raw email bodies, raw article bodies, or full private content in analytics

8. **Architecture**
   Two GitHub repositories:

   - fozbolt/briefly-frontend
   - fozbolt/briefly-backend

   Frontend responsibilities:
   - UI rendering
   - local caching
   - navigation
   - interaction handling

   Backend responsibilities:
   - database
   - authentication
   - user preferences
   - integrations
   - digest generation
   - AI tasks
   - analytics ingestion
   - push scheduling

   Additional requirements:
   - all categories, favorites, and reading stats must sync with backend whenever user has internet
   - use provided wireframes for major screens
   - if a page is missing from wireframes, implement it using the same design system, reusable classes, colors, fonts, spacing, and components
   - architecture must support:
     - shared content ingestion and reuse
     - private per-user processing where required
     - horizontally scalable background jobs
     - predictable infrastructure cost at scale
     - multi-tenant isolation
     - aggressive caching where safe
   - architecture must avoid a model where cost scales approximately like:
     - users x categories x repeated LLM calls
   - architecture should instead favor:
     - shared content processing + private module processing + light personalization

9. **User Experience**
   - On first app open for new users:
     - detect country/language using device locale first and IP geolocation only as an optional backend fallback, minimizing retention and not storing raw IP addresses beyond operational necessity, so local and regional news can be offered
     - ask user to confirm or change language
     - start with onboarding, not with login
   - Existing users can use the dedicated login screen.
   - After registration/login, the app can continue into a second-stage setup flow for schedule, feed density, utilities, and integrations.
   - The landing/home experience should match the wireframes and display a modular editorial digest layout.
   - The home/dashboard should support configurable and rearrangeable widgets.
   - Favorites can be saved per category.
   - Email digests must support multiple sources and configurable message counts.
   - The app must support digest audio / listen mode and AI assistant / chat mode as shown in the wireframes.

10. **Design Instructions**
   - Dynamic greeting based on local time.
   - Settings popup/page must support:
     - category selection
     - number of items per category
     - widget rearranging
     - digest frequency / notification schedule
   - Email digests must support multiple sources.
   - Offline-first architecture.
   - Local cache must sync on every app open.
   - Not all screens, popups, micro-steps, OAuth flows, intermediate dialogs, or permission states exist in the provided wireframes.
   - You must implement missing steps such as:
     - OAuth authorization screens
     - intermediate confirmation dialogs
     - loading states
     - error popups
     - empty states
     - permission dialogs
     - account linking flows
     - onboarding continuation states
     - retry states
   - All additional UI must reuse the same **design classes, colors, fonts, spacing, and reusable components** so the design system remains consistent.

11. **Goal for AI**
   - Generate secure and production-ready frontend and backend code.
   - Ensure code is:
     - secure
     - maintainable
     - modular
     - scalable

## Code Quality Rules

- If any HTML-based UI or design exports are provided (for example from Figma), refactor them into a clean React Native component structure.
- Avoid unnecessary wrapper elements or deeply nested container views.
- Extract reusable components whenever patterns repeat (cards, list items, buttons, headers, widget containers).
- Maintain consistent design tokens (colors, fonts, spacing) through reusable styles and shared components.
- Prefer modular architecture over large monolithic screens.
- Digest widgets must be implemented as independent reusable components that can be reordered dynamically on the landing page.
- Use Expo for faster prototyping.
- Use TypeScript across the project.
- Keep business logic out of UI components; screens orchestrate, components render, hooks/services contain logic.
- Create shared UI primitives for buttons, inputs, cards, chips, toggles, modal shells, and section headers.
- Use a centralized theme system for colors, typography, spacing, border radius, shadows, and icon sizing.
- Keep files small and focused.
- Use custom hooks for reusable stateful logic (digest fetching, onboarding progress, cache sync, notifications, settings).
- Separate presentational components from container logic.
- Use consistent naming conventions.
- Avoid duplicated API calls.
- Centralize backend communication in service layers.
- Implement loading, empty, error, offline, and retry states.
- Use proper form validation.
- Prefer FlatList/SectionList for long content.
- Memoize expensive derived values to prevent rerenders.
- Make UI responsive across common phone sizes.
- Use accessibility-friendly touch targets.
- Keep navigation modular.
- Store constants and route names in dedicated files.
- Write reusable utility functions for formatting dates, greetings, time-of-day labels, digest item mapping, and category normalization.
- Add comments only where logic is non-obvious.
- Before creating a new component, check whether an equivalent shared component already exists and reuse it.
