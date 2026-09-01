import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { platformService } from '../services/platform';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title?: string;
  message: string;
  duration?: number;
}

export type ThemeMode = 'light' | 'dark' | 'system';

interface UIState {
  isSidebarCollapsed: boolean;
  isMobileNavOpen: boolean;
  isGlobalSearchOpen: boolean;
  isBarcodeModalOpen: boolean;
  barcodeScannerContext: 'billing' | 'inventory' | 'general';
  theme: ThemeMode;
  toasts: ToastMessage[];
  
  // Actions
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleMobileNav: () => void;
  setMobileNavOpen: (open: boolean) => void;
  setGlobalSearchOpen: (open: boolean) => void;
  setBarcodeModalOpen: (open: boolean, context?: 'billing' | 'inventory' | 'general') => void;
  setTheme: (theme: ThemeMode) => void;
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  removeToast: (id: string) => void;
}

export function applyThemeToDom(theme: ThemeMode) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const root = document.documentElement;
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = theme === 'dark' || (theme === 'system' && prefersDark);

  if (isDark) {
    root.classList.add('dark');
    root.style.colorScheme = 'dark';
  } else {
    root.classList.remove('dark');
    root.style.colorScheme = 'light';
  }

  // Synchronize native Android/iOS status bar color
  platformService.configureStatusBar(isDark);
}

// Initial theme application from localStorage if available
if (typeof window !== 'undefined') {
  try {
    const raw = localStorage.getItem('stockflow_ui_preferences');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.state?.theme) {
        applyThemeToDom(parsed.state.theme);
      }
    } else {
      applyThemeToDom('light');
    }
  } catch {
    applyThemeToDom('light');
  }

  // Real-time listener for OS preference changes when in 'system' mode
  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const handleSystemThemeChange = () => {
    const activeTheme = useUIStore.getState().theme;
    if (activeTheme === 'system') {
      applyThemeToDom('system');
    }
  };

  if (mediaQuery.addEventListener) {
    mediaQuery.addEventListener('change', handleSystemThemeChange);
  } else if ((mediaQuery as any).addListener) {
    (mediaQuery as any).addListener(handleSystemThemeChange);
  }
}

export const useUIStore = create<UIState>()(
  persist(
    (set, get) => ({
      isSidebarCollapsed: false,
      isMobileNavOpen: false,
      isGlobalSearchOpen: false,
      isBarcodeModalOpen: false,
      barcodeScannerContext: 'billing',
      theme: 'light',
      toasts: [],

      toggleSidebar: () => set((state) => ({ isSidebarCollapsed: !state.isSidebarCollapsed })),
      setSidebarCollapsed: (collapsed) => set({ isSidebarCollapsed: collapsed }),
      toggleMobileNav: () => set((state) => ({ isMobileNavOpen: !state.isMobileNavOpen })),
      setMobileNavOpen: (open) => set({ isMobileNavOpen: open }),
      setGlobalSearchOpen: (open) => set({ isGlobalSearchOpen: open }),
      setBarcodeModalOpen: (open, context) =>
        set((state) => ({
          isBarcodeModalOpen: open,
          barcodeScannerContext: context || (open ? state.barcodeScannerContext : 'billing'),
        })),

      setTheme: (theme) => {
        set({ theme });
        applyThemeToDom(theme);
      },

      addToast: (toast) => {
        const id = Math.random().toString(36).substring(2, 9);
        const newToast: ToastMessage = { ...toast, id, duration: toast.duration || 4000 };
        
        set((state) => ({ toasts: [...state.toasts, newToast] }));

        setTimeout(() => {
          get().removeToast(id);
        }, newToast.duration);
      },

      removeToast: (id) => {
        set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
      },
    }),
    {
      name: 'stockflow_ui_preferences',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        theme: state.theme,
        isSidebarCollapsed: state.isSidebarCollapsed,
      }),
      onRehydrateStorage: () => (state) => {
        if (state?.theme) {
          applyThemeToDom(state.theme);
        }
      },
    }
  )
);

