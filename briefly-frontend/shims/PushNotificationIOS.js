/**
 * Shim for react-native/Libraries/PushNotificationIOS/PushNotificationIOS.
 *
 * The native module (RNCPushNotificationIOS) is not linked in this build,
 * but `metroImportAll` or wildcard imports trigger the lazy getter on
 * react-native's index.js, which evaluates `new NativeEventEmitter(null)`
 * and crashes with "requires a non-null argument".
 *
 * This shim is wired via metro.config.js so the real module is never loaded.
 */

class PushNotificationIOS {
  static presentLocalNotification() {}
  static scheduleLocalNotification() {}
  static cancelAllLocalNotifications() {}
  static removeAllDeliveredNotifications() {}
  static getDeliveredNotifications(callback) {
    callback([]);
  }
  static removeDeliveredNotifications() {}
  static setApplicationIconBadgeNumber() {}
  static getApplicationIconBadgeNumber(callback) {
    callback(0);
  }
  static cancelLocalNotifications() {}
  static getScheduledLocalNotifications(callback) {
    callback([]);
  }
  static addEventListener() {
    return { remove: () => {} };
  }
  static removeEventListener() {}
  static requestPermissions() {
    return Promise.resolve({ alert: false, badge: false, sound: false });
  }
  static abandonPermissions() {}
  static checkPermissions(callback) {
    callback({ alert: false, badge: false, sound: false });
  }
  static getInitialNotification() {
    return Promise.resolve(null);
  }
}

export default PushNotificationIOS;
