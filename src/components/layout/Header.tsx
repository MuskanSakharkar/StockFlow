import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Search,
  Plus,
  QrCode,
  Bell,
  Sun,
  Moon,
  Monitor,
  ShoppingCart,
  Store,
} from 'lucide-react';
import { useUIStore } from '../../stores/uiStore';
import { useAuthStore } from '../../stores/authStore';
import { useNotificationStore } from '../../stores/notificationStore';
import { StockFlowLogo } from '../ui/StockFlowLogo';
import { cn } from '../../lib/utils';

export const Header: React.FC = () => {
  const { theme, setTheme, setGlobalSearchOpen, setBarcodeModalOpen } = useUIStore();
  const { currentShop } = useAuthStore();
  const { unreadCount, setNotificationPanelOpen, loadNotifications } = useNotificationStore();
  const navigate = useNavigate();

  React.useEffect(() => {
    if (currentShop?.id) {
      loadNotifications(currentShop.id, currentShop.expiry_alert_days || 30);
    }
  }, [currentShop?.id, loadNotifications]);

  const toggleTheme = () => {
    if (theme === 'light') setTheme('dark');
    else if (theme === 'dark') setTheme('system');
    else setTheme('light');
  };

  return (
    <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-3 sm:px-6 flex items-center justify-between sticky top-0 z-20 shrink-0 w-full min-w-0">
      {/* Mobile / Tablet / Desktop Logo & Store Brand Info */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
        <div className="lg:hidden shrink-0">
          <StockFlowLogo size="sm" />
        </div>
        {/* Shop Logo & Name - Hidden on Mobile (< md: 768px), Visible on Tablet & Desktop (>= md:) */}
        <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 min-w-0">
          {currentShop?.logo_url ? (
            <img
              src={currentShop.logo_url}
              alt={currentShop.name || 'Store Logo'}
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg object-contain bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700/80 p-0.5 shrink-0 shadow-2xs"
              onError={(e) => {
                (e.currentTarget as HTMLElement).style.display = 'none';
                const fb = e.currentTarget.nextElementSibling as HTMLElement;
                if (fb) fb.style.display = 'flex';
              }}
            />
          ) : null}
          <div
            className={cn(
              'w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 items-center justify-center shrink-0',
              currentShop?.logo_url ? 'hidden' : 'flex'
            )}
          >
            <Store className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
          <div className="min-w-0">
            <span className="font-bold text-slate-800 dark:text-slate-200 truncate block max-w-[130px] md:max-w-[180px] lg:max-w-[220px] text-xs sm:text-sm leading-tight">
              {currentShop?.name || 'StockFlow Retail'}
            </span>
            <span className="text-[10px] text-slate-400 dark:text-slate-500 capitalize hidden lg:block leading-tight">
              {currentShop?.business_type?.replace('_', ' ') || 'Store'}
            </span>
          </div>
        </div>
      </div>

      {/* Global Search Bar Trigger */}
      <div className="flex-1 max-w-md mx-2 sm:mx-3 lg:mx-4 min-w-0 hidden md:block">
        <button
          type="button"
          onClick={() => setGlobalSearchOpen(true)}
          className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs transition-all hover:border-slate-300 dark:hover:border-slate-600 min-w-0 overflow-hidden"
        >
          <div className="flex items-center gap-2 min-w-0 overflow-hidden">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <span className="truncate">Search products, bills, barcode, customers...</span>
          </div>
          <kbd className="hidden lg:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-500 shadow-2xs shrink-0 ml-2">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Right Action Icons & Buttons */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        {/* Mobile search button */}
        <button
          onClick={() => setGlobalSearchOpen(true)}
          className="md:hidden p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
          title="Search"
        >
          <Search className="w-5 h-5" />
        </button>

        {/* Barcode scanner quick button */}
        <button
          onClick={() => setBarcodeModalOpen(true)}
          className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-blue-600 transition-colors shrink-0"
          title="Open Barcode Scanner"
        >
          <QrCode className="w-5 h-5" />
        </button>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          title={`Theme: ${theme}`}
        >
          {theme === 'dark' ? (
            <Moon className="w-5 h-5 text-indigo-400" />
          ) : theme === 'light' ? (
            <Sun className="w-5 h-5 text-amber-500" />
          ) : (
            <Monitor className="w-5 h-5 text-slate-400" />
          )}
        </button>

        {/* Notifications Icon */}
        <button
          onClick={() => setNotificationPanelOpen(true)}
          className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 relative transition-colors shrink-0"
          title="Notifications & Alerts"
        >
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 px-1 min-w-[16px] h-4 rounded-full bg-rose-600 text-white text-[9px] font-extrabold flex items-center justify-center ring-2 ring-white dark:ring-slate-900 animate-pulse">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        {/* Primary POS Action Button */}
        <NavLink
          to="/billing"
          className="hidden sm:inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm shadow-blue-600/20 transition-all active:scale-[0.98] shrink-0"
        >
          <ShoppingCart className="w-4 h-4" />
          <span className="hidden md:inline lg:inline">New Bill</span>
          <span className="inline md:hidden">Bill</span>
        </NavLink>
      </div>
    </header>
  );
};
