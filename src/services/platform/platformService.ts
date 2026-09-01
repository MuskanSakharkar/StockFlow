import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Keyboard } from '@capacitor/keyboard';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

export type PlatformType = 'web' | 'android' | 'ios';

export const platformService = {
  /**
   * Returns true if running inside native Capacitor container (Android or iOS).
   */
  isNative(): boolean {
    return Capacitor.isNativePlatform();
  },

  /**
   * Returns the current running platform.
   */
  getPlatform(): PlatformType {
    const p = Capacitor.getPlatform();
    if (p === 'android') return 'android';
    if (p === 'ios') return 'ios';
    return 'web';
  },

  isAndroid(): boolean {
    return Capacitor.getPlatform() === 'android';
  },

  isIos(): boolean {
    return Capacitor.getPlatform() === 'ios';
  },

  isWeb(): boolean {
    return !Capacitor.isNativePlatform();
  },

  /**
   * Trigger light haptic vibration feedback for barcode scans and quick actions.
   */
  async hapticImpact(style: ImpactStyle = ImpactStyle.Light): Promise<void> {
    if (!this.isNative()) {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(30);
        } catch {}
      }
      return;
    }
    try {
      await Haptics.impact({ style });
    } catch (err) {
      console.warn('Haptics impact error:', err);
    }
  },

  /**
   * Trigger success or error haptic feedback.
   */
  async hapticNotification(type: NotificationType = NotificationType.Success): Promise<void> {
    if (!this.isNative()) {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(type === NotificationType.Error ? [50, 50, 50] : [40, 30, 40]);
        } catch {}
      }
      return;
    }
    try {
      await Haptics.notification({ type });
    } catch (err) {
      console.warn('Haptics notification error:', err);
    }
  },

  /**
   * Configures status bar styling to match current light/dark theme.
   */
  async configureStatusBar(isDark: boolean): Promise<void> {
    if (!this.isNative()) return;
    try {
      if (this.isAndroid() || this.isIos()) {
        await StatusBar.setStyle({
          style: isDark ? Style.Dark : Style.Light,
        });
        if (this.isAndroid()) {
          await StatusBar.setBackgroundColor({
            color: isDark ? '#0f172a' : '#f8fafc',
          });
        }
      }
    } catch (err) {
      console.warn('Failed to configure status bar:', err);
    }
  },

  /**
   * Initializes platform-level integrations including Android back button and keyboard handling.
   * @param onNavigateBack Callback when back button is pressed and no modal is active
   */
  initializePlatform(onNavigateBack?: () => boolean | void): () => void {
    if (!this.isNative()) return () => {};

    // Initial Status Bar configuration
    const isDark = document.documentElement.classList.contains('dark');
    this.configureStatusBar(isDark);

    // Setup Android Hardware Back Button listener
    let backButtonHandle: any = null;

    if (this.isAndroid()) {
      App.addListener('backButton', async ({ canGoBack }) => {
        // 1. Check Zustand UI stores for active global modals / drawers
        try {
          const { useUIStore } = await import('../../stores/uiStore');
          const ui = useUIStore.getState();
          if (ui.isBarcodeModalOpen) {
            ui.setBarcodeModalOpen(false);
            return;
          }
          if (ui.isGlobalSearchOpen) {
            ui.setGlobalSearchOpen(false);
            return;
          }
          if (ui.isMobileNavOpen) {
            ui.setMobileNavOpen(false);
            return;
          }
        } catch {}

        try {
          const { useNotificationStore } = await import('../../stores/notificationStore');
          const notif = useNotificationStore.getState();
          if (notif.isNotificationPanelOpen) {
            notif.setNotificationPanelOpen(false);
            return;
          }
        } catch {}

        // 2. Check if any custom or standard modal / dialog / drawer is currently visible in DOM
        const activeModal = document.querySelector('[role="dialog"], .stockflow-modal, [data-modal-open="true"]');
        const activeCloseBtn = activeModal?.querySelector('button[aria-label="Close modal"], button[aria-label="Close"], .modal-close-btn') as HTMLElement;
        
        if (activeCloseBtn) {
          activeCloseBtn.click();
          return;
        }

        // 3. Dispatch custom event allowing component handlers to capture back press
        const backEvent = new CustomEvent('stockflow:hardware-back', { cancelable: true });
        const wasPrevented = !window.dispatchEvent(backEvent);
        if (wasPrevented) {
          return;
        }

        // 4. Delegate to caller-provided router navigation handler
        if (onNavigateBack) {
          const handled = onNavigateBack();
          if (handled !== false) {
            return;
          }
        }

        // 5. Default back behavior
        if (canGoBack && window.history.length > 1) {
          window.history.back();
        } else {
          // If on home/dashboard or root with no further back history, exit app cleanly
          App.exitApp();
        }
      }).then((handle) => {
        backButtonHandle = handle;
      });
    }

    // Keyboard configuration
    try {
      Keyboard.setAccessoryBarVisible({ isVisible: true });
    } catch {}

    return () => {
      if (backButtonHandle && typeof backButtonHandle.remove === 'function') {
        backButtonHandle.remove();
      }
    };
  },
};
