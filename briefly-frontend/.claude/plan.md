# Plan: Expand Bri to Manage All Settings via Chat

## Goal
Allow users to manage all app settings through Bri chat, except delete account and change email/password. Changes should take effect immediately in the background (HomeScreen/SettingsScreen react to preference changes).

## Architecture

**Approach: Expanded regex-based intent matching** in `chatService.ts` `handleSettingsIntent()`. This is instant (no API call), works offline, and follows the existing pattern. The LLM fallback already handles ambiguous cases.

**Reactivity: HomeScreen subscribes to preference changes** via the existing `subscribeToPreferenceChanges()` listener, triggering a reload when Bri modifies preferences.

## Files to Change

### 1. `src/services/chatService.ts` — Main changes

**New imports needed:**
- `setWidgetLayoutPreferences, getWidgetLayoutPreferences, setWidgetOrderPreferences, getWidgetOrderPreferences, setSelectedPortfolioSymbols, setNewsCategoryPreferences, setDigestSchedule, setSocialPulsePreferences, setQuoteFactPreferences, setUtilitySocialPreferences, getUtilitySocialPreferences, setAppTheme, setLanguage`
- `applyLanguagePreference, APP_LANGUAGE_OPTIONS, LANGUAGE_LABELS` from `../../i18n`
- `updateCurrentUserProfile` from authService

**Add `WIDGET_NAME_MAP`** — maps natural language names to `WidgetPreferenceKey`:
```
"morning briefing" / "morning" → morningBriefing
"daily pulse" / "pulse" → dailyPulse
"three things" / "news signals" / "signals" → threeThings
"personalized news" → personalizedNews
"email digest" / "email" → emailDigest
"upcoming tasks" / "tasks" → upcomingTasks
"unread messages" / "messages" → unreadMessages
"social pulse" / "social" → socialPulse
"finance overview" / "finance" / "portfolio widget" → financeOverview
"knowledge" / "learning" → knowledgeLearning
"career" / "productivity" → careerProductivity
"recommendations" → recommendations
"quote" / "quote of day" → quoteOfDay
"daily fact" / "fact" → dailyFact
```

**Add `LANGUAGE_NAME_MAP`** — maps language names to codes:
```
"english" → "en", "croatian"/"hrvatski" → "hr", "german"/"deutsch" → "de", etc.
```

**Add `NEWS_CATEGORY_ALIASES`** — maps natural language to category IDs:
```
"geopolitics"/"politics" → "geopolitics", "tech"/"technology" → "technology", etc.
```

**New intent handlers in `handleSettingsIntent()`:**

1. **Widget enable/disable**: `/(enable|disable|turn on|turn off|show|hide) .* (widget name)/`
   - Resolve widget key from WIDGET_NAME_MAP
   - Call `setWidgetLayoutPreferences()` with updated layout

2. **Widget reorder**: `/(move) .* (widget name) .* (up|down|to top|to bottom)/`
   - Call `setWidgetOrderPreferences()` with reordered array

3. **Portfolio add/remove**: `/(add|remove) .* (SYMBOL) .* (portfolio|stock|asset)/` or `/(add|remove) .* (portfolio|stock) .* (SYMBOL)/`
   - Call `setSelectedPortfolioSymbols()` with updated array

4. **Theme**: `/(set|switch|change) .* (dark|light|system) .* (theme|mode)/`
   - Call `setAppTheme()`

5. **Language**: `/(set|switch|change) .* language .* (to)? (language name)/`
   - Resolve language code from LANGUAGE_NAME_MAP
   - Call `applyLanguagePreference()`

6. **Digest schedule enable/disable**: `/(enable|disable) .* (morning|midday|evening) .* (digest|recap|break)/`
   - Find schedule item by name match, toggle `enabled`
   - Call `setDigestSchedule()`

7. **News category quantity**: `/(set|change) .* (category name) .* (news|quantity) .* (to)? (\d+)/`
   - Find category by ID/name match, update quantity
   - Call `setNewsCategoryPreferences()`

8. **Social pulse counts**: `/(set) .* (twitter|linkedin) .* (count|to) .* (\d+)/`
   - Call `setSocialPulsePreferences()`

9. **Quote/fact counts**: `/(set) .* (quotes?|facts?) .* (per day|count|to) .* (\d+)/`
   - Call `setQuoteFactPreferences()`

10. **Profile name**: `/(change|set|update) .* (name|display name) .* (to) (.+)/`
    - Call `updateCurrentUserProfile({ fullName: newName })`

11. **Utility/social toggles**: `/(enable|disable) .* (daily job tips|linkedin newsletter|calendar summaries|task aggregator)/`
    - Call `setUtilitySocialPreferences()`

**Update `buildSettingsSummary()`** to include all settings: widgets, portfolio, theme, language, news categories, quotes/facts, social pulse, utility toggles.

**Update `SETTINGS_HELP_TEXT`** to list all available commands.

### 2. `src/screens/main/HomeScreen.tsx` — Subscribe to preference changes

Add a `useEffect` that:
- Calls `subscribeToPreferenceChanges()` on mount
- When preferences change, calls `loadPreferences()` + `loadDigestData()` to refresh the UI
- Returns unsubscribe function on unmount

This ensures the home screen updates immediately when Bri changes any setting.

### 3. `src/locales/en.json` — New i18n keys

Add Bri settings suggestion chips:
- `bri.appSuggestManageWidgets`: "Manage my widgets"
- `bri.appSuggestChangeSettings`: "Change a setting"

### 4. `src/locales/hr.json` — Croatian translations

Add corresponding Croatian keys + the pending `settings.managePortfolio` key.

## Not changing
- BriChatScreen.tsx — no UI changes needed, it just sends messages through `sendBriMessage()`
- SettingsScreen.tsx — already reloads state on mount; will also benefit from preference subscription if user navigates back
- No new LLM prompts needed — all handled with local regex matching

## Testing approach
- Verify TypeScript compiles
- Run existing tests to ensure no regressions
- Manual testing: send Bri various commands and verify settings change
