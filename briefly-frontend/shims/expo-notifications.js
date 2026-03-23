/**
 * Shim for expo-notifications.
 *
 * The real native module is excluded from autolinking (Personal Team builds),
 * but the JS package in node_modules still evaluates `new NativeEventEmitter()`
 * with a null native module, which crashes the app.
 *
 * This shim is wired via metro.config.js so the real package is never loaded.
 * Every exported function is a safe no-op / stub.
 */

// Constants
export const AndroidImportance = {
  DEFAULT: 3,
  HIGH: 4,
  LOW: 2,
  MAX: 5,
  MIN: 1,
  NONE: 0,
  UNSPECIFIED: -1000,
};

export const DEFAULT_ACTION_IDENTIFIER = 'expo.modules.notifications.actions.DEFAULT';

// Permission stubs
export async function getPermissionsAsync() {
  return { status: 'undetermined', expires: 'never', granted: false, canAskAgain: true };
}

export async function requestPermissionsAsync() {
  return { status: 'undetermined', expires: 'never', granted: false, canAskAgain: true };
}

// Token stubs
export async function getExpoPushTokenAsync() {
  throw new Error('expo-notifications native module is not available (excluded from autolinking).');
}

export async function getDevicePushTokenAsync() {
  throw new Error('expo-notifications native module is not available (excluded from autolinking).');
}

// Notification handler
export function setNotificationHandler(_handler) {
  // no-op
}

// Channel stubs (Android)
export async function setNotificationChannelAsync(_id, _config) {
  return null;
}

export async function getNotificationChannelsAsync() {
  return [];
}

export async function deleteNotificationChannelAsync(_id) {
  // no-op
}

// Schedule stubs
export async function scheduleNotificationAsync(_config) {
  console.warn('[expo-notifications shim] scheduleNotificationAsync is a no-op.');
  return 'shim-notification-id';
}

export async function cancelScheduledNotificationAsync(_id) {
  // no-op
}

export async function cancelAllScheduledNotificationsAsync() {
  // no-op
}

export async function getAllScheduledNotificationsAsync() {
  return [];
}

// Badge stubs
export async function getBadgeCountAsync() {
  return 0;
}

export async function setBadgeCountAsync(_count) {
  return true;
}

// Presentation stubs
export async function presentNotificationAsync(_content) {
  return 'shim-notification-id';
}

export async function dismissNotificationAsync(_id) {
  // no-op
}

export async function dismissAllNotificationsAsync() {
  // no-op
}

export async function getPresentedNotificationsAsync() {
  return [];
}

// Listener stubs — return a subscription object with a remove() no-op
function stubSubscription() {
  return { remove: () => {} };
}

export function addNotificationReceivedListener(_listener) {
  return stubSubscription();
}

export function addNotificationsDroppedListener(_listener) {
  return stubSubscription();
}

export function addNotificationResponseReceivedListener(_listener) {
  return stubSubscription();
}

export async function getLastNotificationResponseAsync() {
  return null;
}

// Categories
export async function setNotificationCategoryAsync(_id, _actions) {
  return null;
}

export async function getNotificationCategoriesAsync() {
  return [];
}

export async function deleteNotificationCategoryAsync(_id) {
  return true;
}
