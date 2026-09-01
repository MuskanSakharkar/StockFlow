import { LocalNotifications, ScheduleOptions } from '@capacitor/local-notifications';
import { platformService } from './platformService';

export interface AppNotification {
  id?: number;
  title: string;
  body: string;
  extra?: Record<string, any>;
  scheduleAt?: Date;
}

export const nativeNotificationService = {
  /**
   * Initializes notification channels on Android.
   */
  async initialize(): Promise<void> {
    if (!platformService.isNative()) return;

    try {
      if (platformService.isAndroid()) {
        await LocalNotifications.createChannel({
          id: 'stockflow_alerts',
          name: 'StockFlow Alerts & Inventory',
          description: 'Notifications for low stock, expiry, and daily billing summaries',
          importance: 4, // High
          visibility: 1, // Public
          sound: 'default',
          vibration: true,
        });
      }
    } catch (err) {
      console.warn('Failed to create notification channel:', err);
    }
  },

  /**
   * Requests notification permissions from the user.
   */
  async requestPermissions(): Promise<boolean> {
    if (platformService.isNative()) {
      try {
        const res = await LocalNotifications.requestPermissions();
        return res.display === 'granted';
      } catch (err) {
        console.warn('Error requesting native notification permissions:', err);
        return false;
      }
    }

    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        const res = await Notification.requestPermission();
        return res === 'granted';
      } catch (err) {
        console.warn('Error requesting web notification permissions:', err);
        return false;
      }
    }

    return false;
  },

  /**
   * Checks if notification permission is granted.
   */
  async checkPermissions(): Promise<boolean> {
    if (platformService.isNative()) {
      try {
        const res = await LocalNotifications.checkPermissions();
        return res.display === 'granted';
      } catch {
        return false;
      }
    }

    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission === 'granted';
    }

    return false;
  },

  /**
   * Sends a local notification immediately or at a scheduled time.
   */
  async scheduleNotification(notification: AppNotification): Promise<boolean> {
    const { title, body, extra, scheduleAt } = notification;
    const notifId = notification.id || Math.floor(Date.now() % 2147483647);

    try {
      if (platformService.isNative()) {
        const scheduleOptions: ScheduleOptions = {
          notifications: [
            {
              title,
              body,
              id: notifId,
              channelId: 'stockflow_alerts',
              extra: extra || {},
              schedule: scheduleAt ? { at: scheduleAt } : undefined,
              smallIcon: 'ic_launcher_round',
              iconColor: '#2563eb',
            },
          ],
        };

        await LocalNotifications.schedule(scheduleOptions);
        return true;
      }

      // Web notification fallback
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
        new Notification(title, {
          body,
          icon: '/favicon.ico',
        });
        return true;
      }

      return false;
    } catch (err) {
      console.warn('Failed to schedule notification:', err);
      return false;
    }
  },
};
