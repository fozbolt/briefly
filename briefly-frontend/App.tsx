import React, { useCallback, useEffect, useState, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppNavigator } from './src/navigation';
import { initI18n } from './src/i18n';
import { initAnalytics, track, resetSession, flush as flushAnalytics, onRateLimited } from './src/services/analyticsService';
import { Toast } from './src/components/common';
import * as Notifications from 'expo-notifications';

export default function App() {
  const [ready, setReady] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | undefined>(undefined);
  const appState = useRef<AppStateStatus>(AppState.currentState);

  const handleToastDismiss = useCallback(() => setToastMessage(undefined), []);

  // Subscribe to analytics rate-limit notifications
  useEffect(() => {
    const unsubscribe = onRateLimited((msg) => setToastMessage(msg));
    return unsubscribe;
  }, []);

  useEffect(() => {
    const bootstrap = async () => {
      await initI18n();
      await initAnalytics();
      track('app_open');
      setReady(true);
    };
    bootstrap();
  }, []);

  // Track app_open on foreground resume
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (appState.current === 'active' && nextState.match(/inactive|background/)) {
        void flushAnalytics();
      }
      if (appState.current.match(/inactive|background/) && nextState === 'active') {
        resetSession();
        track('app_open');
      }
      appState.current = nextState;
    });
    return () => subscription.remove();
  }, []);

  // Track push_opened when user taps a push notification
  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data ?? {};
      track('push_opened', {
        notification_id: response.notification.request.identifier,
        notification_type: data.type ?? 'unknown',
      });
    });
    return () => subscription.remove();
  }, []);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <AppNavigator />
        <Toast message={toastMessage} onDismiss={handleToastDismiss} />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
