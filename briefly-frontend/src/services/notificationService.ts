import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

let scheduledPriceAlertId: string | null = null;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function enablePriceAlerts(): Promise<boolean> {
  const { status: currentStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = currentStatus;

  if (currentStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    return false;
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('price-alerts', {
      name: 'Price Alerts',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  if (scheduledPriceAlertId) {
    await Notifications.cancelScheduledNotificationAsync(scheduledPriceAlertId);
  }

  scheduledPriceAlertId = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Price Alert Enabled',
      body: 'We will notify you when tracked assets move significantly.',
    },
    trigger: {
      seconds: 5,
      channelId: Platform.OS === 'android' ? 'price-alerts' : undefined,
      repeats: false,
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
    },
  });

  return true;
}

export async function disablePriceAlerts(): Promise<void> {
  if (scheduledPriceAlertId) {
    await Notifications.cancelScheduledNotificationAsync(scheduledPriceAlertId);
    scheduledPriceAlertId = null;
  }
}

