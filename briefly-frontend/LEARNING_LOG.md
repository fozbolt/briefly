# Briefly - AI Learning Log

This file records mistakes, corrections, and lessons learned during development so they are not repeated in future iterations.

---

## Session 1 — 2026-03-09 — Phase 1 Prototype Setup

### Lesson 1: Background agent coordination requires file existence checks
- **What happened:** Launched 4 background agents in parallel to build screen files. Some agents timed out or didn't complete all files, leaving gaps in the screen inventory.
- **Fix:** After background agents complete, always run an explicit file existence audit before proceeding to integration/navigation work.
- **Rule:** Never assume parallel agent outputs are complete. Verify artifacts exist and have content.

### Lesson 2: Expo project initialization must precede dependency install
- **What happened:** Nearly tried to install navigation deps before `create-expo-app` completed.
- **Fix:** Sequenced the commands with `&&` and verified project structure before adding dependencies.
- **Rule:** Always confirm `package.json` exists before running `npx expo install`.

### Lesson 3: React Navigation v7 API differences
- **What happened:** React Navigation v7 (installed via Expo SDK 55) has slightly different APIs from v6 docs commonly found online.
- **Fix:** Used the correct `createNativeStackNavigator` from `@react-navigation/native-stack` and `createBottomTabNavigator` from `@react-navigation/bottom-tabs` with v7-compatible options.
- **Rule:** Always check installed package versions before writing navigation code. Don't assume v6 patterns work in v7.

### Lesson 4: Design token extraction should happen before writing components
- **What happened:** Extracted design tokens from HTML exports after already starting to write common components, requiring some back-and-forth.
- **Fix:** Created a formal `design-tokens.md` reference file and stored it in project memory.
- **Rule:** Always extract and document the design system (colors, typography, spacing, radius, shadows) from design files FIRST, before writing any UI code.

### Lesson 5: Mock data should be centralized in one file early
- **What happened:** Created `mockData.ts` early and all screen agents referenced it consistently.
- **What went right:** This prevented duplicate/inconsistent mock data across screens.
- **Rule:** Always create a single source of truth for mock data before building screens. Screens import from it, never define their own inline mock data.

### Lesson 6: SafeAreaView requires SafeAreaProvider at root
- **What happened:** Using `SafeAreaView` from `react-native-safe-area-context` requires `SafeAreaProvider` wrapping the entire app.
- **Fix:** Added `SafeAreaProvider` in `App.tsx` wrapping `AppNavigator`.
- **Rule:** Always include `SafeAreaProvider` at the root when using `react-native-safe-area-context`.

### Lesson 7: GestureHandlerRootView is required for gesture handler
- **What happened:** `react-native-gesture-handler` requires `GestureHandlerRootView` wrapping the app for gestures to work, especially with bottom tabs.
- **Fix:** Added `GestureHandlerRootView` with `flex: 1` as the outermost wrapper in `App.tsx`.
- **Rule:** Always wrap with `GestureHandlerRootView` when using `react-native-gesture-handler`.

---

## Patterns Established

### File Naming Convention
- Screens: `PascalCaseScreen.tsx` (e.g., `HomeScreen.tsx`, `LoginScreen.tsx`)
- Components: `PascalCase.tsx` (e.g., `Button.tsx`, `Card.tsx`)
- Hooks: `useCamelCase.ts` (e.g., `useGreeting.ts`)
- Data/Utils: `camelCase.ts` (e.g., `mockData.ts`)

### Import Pattern
```typescript
// External
import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

// Internal - theme
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';

// Internal - components
import { Button, Card, Header } from '../../components/common';

// Internal - data
import { mockUser } from '../../data/mockData';
```

### Screen Structure Pattern
```typescript
export const XxxScreen = ({ navigation }: any) => {
  // State
  // Handlers
  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <ScrollView>
        {/* Content */}
      </ScrollView>
      {/* Fixed bottom button if needed */}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({ ... });
```

### Component Export Pattern
- Always use named exports: `export const ComponentName`
- Never use default exports for components
- Index files re-export: `export { Component } from './Component';`

---

*This log will be updated as development continues.*
