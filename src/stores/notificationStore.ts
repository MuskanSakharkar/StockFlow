import { create } from 'zustand';
import { NotificationItem } from '../types';
import { notificationService } from '../services/notifications/notificationService';

interface NotificationState {
  notifications: NotificationItem[];
  unreadCount: number;
  isLoading: boolean;
  isNotificationPanelOpen: boolean;
  filterCategory: 'all' | 'stock' | 'expiry' | 'sales';
  
  // Actions
  setNotificationPanelOpen: (open: boolean) => void;
  setFilterCategory: (category: 'all' | 'stock' | 'expiry' | 'sales') => void;
  loadNotifications: (shopId: string, expiryDays?: number) => Promise<void>;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearAll: () => void;
  deleteNotification: (id: string) => void;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,
  isNotificationPanelOpen: false,
  filterCategory: 'all',

  setNotificationPanelOpen: (open) => set({ isNotificationPanelOpen: open }),
  
  setFilterCategory: (category) => set({ filterCategory: category }),

  loadNotifications: async (shopId: string, expiryDays: number = 30) => {
    if (!shopId) return;

    set({ isLoading: true });
    try {
      const generated = await notificationService.generateShopNotifications({
        shopId,
        expiryDays,
      });

      // Retrieve locally read notification IDs
      const readIds = new Set<string>();
      try {
        const stored = localStorage.getItem(`stockflow_read_notifications_${shopId}`);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            parsed.forEach((id: string) => readIds.add(id));
          }
        }
      } catch {}

      const updated = generated.map((item) => ({
        ...item,
        is_read: readIds.has(item.id),
      }));

      const unreadCount = updated.filter((n) => !n.is_read).length;

      set({
        notifications: updated,
        unreadCount,
        isLoading: false,
      });
    } catch (err) {
      console.warn('Error loading notifications:', err);
      set({ isLoading: false });
    }
  },

  markAsRead: (id: string) => {
    const { notifications } = get();
    const updated = notifications.map((n) => (n.id === id ? { ...n, is_read: true } : n));
    const unreadCount = updated.filter((n) => !n.is_read).length;

    set({ notifications: updated, unreadCount });

    // Persist read state
    try {
      const currentShopId = notifications[0]?.shop_id;
      if (currentShopId) {
        const readIds = updated.filter((n) => n.is_read).map((n) => n.id);
        localStorage.setItem(`stockflow_read_notifications_${currentShopId}`, JSON.stringify(readIds));
      }
    } catch {}
  },

  markAllAsRead: () => {
    const { notifications } = get();
    const updated = notifications.map((n) => ({ ...n, is_read: true }));

    set({ notifications: updated, unreadCount: 0 });

    try {
      const currentShopId = notifications[0]?.shop_id;
      if (currentShopId) {
        const readIds = updated.map((n) => n.id);
        localStorage.setItem(`stockflow_read_notifications_${currentShopId}`, JSON.stringify(readIds));
      }
    } catch {}
  },

  clearAll: () => {
    set({ notifications: [], unreadCount: 0 });
  },

  deleteNotification: (id: string) => {
    const { notifications } = get();
    const updated = notifications.filter((n) => n.id !== id);
    const unreadCount = updated.filter((n) => !n.is_read).length;
    set({ notifications: updated, unreadCount });
  },
}));
