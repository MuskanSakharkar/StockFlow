import { NotificationItem, Product, Bill } from '../../types';
import { productsService } from '../supabase/productsService';
import { billsService } from '../supabase/billsService';
import { isSupabaseConfigured, supabase } from '../supabase/client';

export interface ScanNotificationOptions {
  shopId: string;
  lowStockThreshold?: number;
  expiryDays?: number;
}

export const notificationService = {
  /**
   * Evaluates inventory status and recent sales to generate active business alerts.
   */
  async generateShopNotifications(options: ScanNotificationOptions): Promise<NotificationItem[]> {
    const { shopId, expiryDays = 30 } = options;
    if (!shopId) return [];

    const notifications: NotificationItem[] = [];
    const now = new Date();
    const todayIso = now.toISOString().split('T')[0];

    try {
      // 1. Fetch current products
      const { data: products } = await productsService.getProducts(shopId, {
        isArchived: false,
        pageSize: 250,
      });

      let outOfStockCount = 0;
      let lowStockCount = 0;
      let expiredCount = 0;
      let expiringSoonCount = 0;

      const expiryThresholdDate = new Date();
      expiryThresholdDate.setDate(expiryThresholdDate.getDate() + expiryDays);
      const thresholdIso = expiryThresholdDate.toISOString().split('T')[0];

      (products || []).forEach((product) => {
        // Stock checks
        if (product.stock_quantity <= 0) {
          outOfStockCount++;
        } else if (product.stock_quantity <= (product.min_stock_level || 5)) {
          lowStockCount++;
        }

        // Expiry checks
        if (product.expiry_date) {
          if (product.expiry_date < todayIso) {
            expiredCount++;
          } else if (product.expiry_date <= thresholdIso) {
            expiringSoonCount++;
          }
        }
      });

      // Generate Out of Stock Alert
      if (outOfStockCount > 0) {
        notifications.push({
          id: `out_stock_${shopId}_${todayIso}`,
          shop_id: shopId,
          title: `${outOfStockCount} Product${outOfStockCount > 1 ? 's' : ''} Out of Stock`,
          message: `${outOfStockCount} item${outOfStockCount > 1 ? 's are' : ' is'} completely depleted (0 stock). Reorder from suppliers immediately.`,
          type: 'error',
          category: 'out_of_stock',
          is_read: false,
          action_url: '/inventory?stock=out_of_stock',
          created_at: new Date().toISOString(),
        });
      }

      // Generate Low Stock Alert
      if (lowStockCount > 0) {
        notifications.push({
          id: `low_stock_${shopId}_${todayIso}`,
          shop_id: shopId,
          title: `${lowStockCount} Product${lowStockCount > 1 ? 's' : ''} Low in Stock`,
          message: `${lowStockCount} item${lowStockCount > 1 ? 's have' : ' has'} reached or fallen below minimum threshold quantity.`,
          type: 'warning',
          category: 'low_stock',
          is_read: false,
          action_url: '/inventory?stock=low_stock',
          created_at: new Date().toISOString(),
        });
      }

      // Generate Expired Alert
      if (expiredCount > 0) {
        notifications.push({
          id: `expired_${shopId}_${todayIso}`,
          shop_id: shopId,
          title: `${expiredCount} Product${expiredCount > 1 ? 's' : ''} Expired`,
          message: `${expiredCount} item${expiredCount > 1 ? 's have' : ' has'} crossed their expiry date. Remove them from active billing shelves.`,
          type: 'error',
          category: 'expiry',
          is_read: false,
          action_url: '/inventory?expiry=expired',
          created_at: new Date().toISOString(),
        });
      }

      // Generate Expiring Soon Alert
      if (expiringSoonCount > 0) {
        notifications.push({
          id: `expiring_${shopId}_${todayIso}`,
          shop_id: shopId,
          title: `${expiringSoonCount} Item${expiringSoonCount > 1 ? 's' : ''} Expiring Soon`,
          message: `${expiringSoonCount} batch item${expiringSoonCount > 1 ? 's will' : ' will'} expire within the next ${expiryDays} days. Consider promotional discounts.`,
          type: 'warning',
          category: 'expiry',
          is_read: false,
          action_url: '/inventory?expiry=expiring_soon',
          created_at: new Date().toISOString(),
        });
      }

      // 2. Fetch today's sales summary
      const { data: bills } = await billsService.getBills(shopId, {
        startDate: todayIso,
        pageSize: 100,
      });

      if (bills && bills.length > 0) {
        const totalSales = bills.reduce((sum, b) => sum + (Number(b.grand_total) || 0), 0);
        const formattedSales = new Intl.NumberFormat('en-IN', {
          maximumFractionDigits: 2,
        }).format(totalSales);

        notifications.push({
          id: `sales_${shopId}_${todayIso}`,
          shop_id: shopId,
          title: `Daily Sales Summary: ₹${formattedSales}`,
          message: `${bills.length} commercial invoice${bills.length > 1 ? 's' : ''} generated today. Click to review full billing analytics.`,
          type: 'success',
          category: 'sales',
          is_read: false,
          action_url: '/reports',
          created_at: new Date().toISOString(),
        });
      }
    } catch (err) {
      console.warn('Failed to compute dynamic notifications:', err);
    }

    return notifications;
  },

  /**
   * Requests browser Web Notification permissions safely without blocking the UI.
   */
  async requestBrowserNotificationPermission(): Promise<NotificationPermission> {
    if (!('Notification' in window)) {
      return 'denied';
    }

    try {
      const permission = await Notification.requestPermission();
      return permission;
    } catch (err) {
      console.warn('Browser notification permission error:', err);
      return 'denied';
    }
  },

  /**
   * Displays native browser toast notification if permission was granted.
   */
  showBrowserNotification(title: string, body: string): void {
    if (!('Notification' in window) || Notification.permission !== 'granted') {
      return;
    }

    try {
      new Notification(title, {
        body,
        icon: '/favicon.ico',
        badge: '/favicon.ico',
      });
    } catch (err) {
      console.warn('Failed to show native browser notification:', err);
    }
  },
};
