import { supabase, isSupabaseConfigured } from './client';
import { RealtimeChannel } from '@supabase/supabase-js';

export interface RealtimeSubscriptionHandlers {
  onProductChange?: (payload: any) => void;
  onBillChange?: (payload: any) => void;
  onInventoryTransaction?: (payload: any) => void;
}

class RealtimeManager {
  private activeChannel: RealtimeChannel | null = null;
  private currentShopId: string | null = null;
  private handlers: RealtimeSubscriptionHandlers = {};

  /**
   * Subscribes to shop-specific real-time changes with automatic deduplication.
   */
  subscribeToShop(shopId: string, handlers: RealtimeSubscriptionHandlers): void {
    if (!isSupabaseConfigured || !shopId) return;

    // If already subscribed to the same shop, update handlers without recreating channel
    if (this.activeChannel && this.currentShopId === shopId) {
      this.handlers = { ...this.handlers, ...handlers };
      return;
    }

    // Unsubscribe from any previous shop channel
    this.unsubscribe();

    this.currentShopId = shopId;
    this.handlers = handlers;

    const channelName = `shop_realtime_${shopId}_${Date.now()}`;
    const channel = supabase.channel(channelName);

    // 1. Products Table Changes (Stock adjustments, price updates, new products)
    channel.on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'products',
        filter: `shop_id=eq.${shopId}`,
      },
      (payload) => {
        if (this.handlers.onProductChange) {
          this.handlers.onProductChange(payload);
        }
      }
    );

    // 2. Bills Table Changes (New sales recorded)
    channel.on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'bills',
        filter: `shop_id=eq.${shopId}`,
      },
      (payload) => {
        if (this.handlers.onBillChange) {
          this.handlers.onBillChange(payload);
        }
      }
    );

    // 3. Inventory Transactions Table Changes
    channel.on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'inventory_transactions',
        filter: `shop_id=eq.${shopId}`,
      },
      (payload) => {
        if (this.handlers.onInventoryTransaction) {
          this.handlers.onInventoryTransaction(payload);
        }
      }
    );

    channel.subscribe((status, err) => {
      if (err) {
        console.warn(`Realtime subscription status for shop ${shopId}:`, status, err);
      }
    });

    this.activeChannel = channel;
  }

  /**
   * Safely unsubscribes and cleans up channel resources to prevent memory leaks.
   */
  unsubscribe(): void {
    if (this.activeChannel) {
      try {
        supabase.removeChannel(this.activeChannel);
      } catch (err) {
        console.warn('Error removing realtime channel:', err);
      }
      this.activeChannel = null;
      this.currentShopId = null;
      this.handlers = {};
    }
  }
}

export const realtimeService = new RealtimeManager();
