import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  TrendingUp,
  Package,
  Calendar,
  X,
  CheckCheck,
  Trash2,
  ExternalLink,
  ShieldAlert,
  Volume2,
} from 'lucide-react';
import { useNotificationStore } from '../../stores/notificationStore';
import { useAuthStore } from '../../stores/authStore';
import { notificationService } from '../../services/notifications/notificationService';
import { formatDateTime } from '../../lib/utils';

export const NotificationDrawer: React.FC = () => {
  const navigate = useNavigate();
  const { currentShop } = useAuthStore();
  const {
    notifications,
    unreadCount,
    isLoading,
    isNotificationPanelOpen,
    filterCategory,
    setNotificationPanelOpen,
    setFilterCategory,
    loadNotifications,
    markAsRead,
    markAllAsRead,
    clearAll,
    deleteNotification,
  } = useNotificationStore();

  useEffect(() => {
    if (currentShop?.id && isNotificationPanelOpen) {
      loadNotifications(currentShop.id, currentShop.expiry_alert_days || 30);
    }
  }, [currentShop?.id, isNotificationPanelOpen, loadNotifications]);

  if (!isNotificationPanelOpen) return null;

  const stockAlertsCount = notifications.filter(
    (n) => n.category === 'low_stock' || n.category === 'out_of_stock'
  ).length;
  const expiryAlertsCount = notifications.filter((n) => n.category === 'expiry').length;
  const salesAlertsCount = notifications.filter((n) => n.category === 'sales').length;

  const categoryTabs = [
    { id: 'all', label: 'All', count: notifications.length },
    { id: 'stock', label: 'Stock Alerts', count: stockAlertsCount },
    { id: 'expiry', label: 'Expiry Alerts', count: expiryAlertsCount },
    { id: 'sales', label: 'Sales Summary', count: salesAlertsCount },
  ];

  const filteredNotifications = notifications.filter((n) => {
    if (filterCategory === 'all') return true;
    if (filterCategory === 'stock') return n.category === 'low_stock' || n.category === 'out_of_stock';
    if (filterCategory === 'expiry') return n.category === 'expiry';
    if (filterCategory === 'sales') return n.category === 'sales';
    return true;
  });

  const handleActionClick = (notification: any) => {
    markAsRead(notification.id);
    setNotificationPanelOpen(false);
    if (notification.action_url) {
      navigate(notification.action_url);
    }
  };

  const handleRequestBrowserPermission = async () => {
    const res = await notificationService.requestBrowserNotificationPermission();
    if (res === 'granted') {
      notificationService.showBrowserNotification(
        'StockFlow Notifications Enabled',
        'You will now receive desktop alerts for low stock and daily sales summaries.'
      );
    }
  };

  const showPermissionBanner =
    'Notification' in window && Notification.permission === 'default';

  return (
    <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/40 dark:bg-slate-950/60 backdrop-blur-xs transition-opacity"
        onClick={() => setNotificationPanelOpen(false)}
      />

      {/* Slide-over Panel - Strictly constrained within viewport with Safe Area Inset Support */}
      <div className="relative w-full sm:max-w-md bg-white dark:bg-slate-900 shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col h-full z-10 animate-in slide-in-from-right duration-200 overflow-hidden max-w-full">
        {/* Header with Safe Area Inset Top for mobile status bar */}
        <div className="pt-[calc(0.875rem+env(safe-area-inset-top,0px))] px-3.5 sm:px-4 pb-3.5 sm:pb-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <h2 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                  Notifications &amp; Alerts
                </h2>
                {unreadCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-blue-600 text-white font-bold shrink-0">
                    {unreadCount}
                  </span>
                )}
              </div>
              <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Live store stock, expiry &amp; commercial alerts
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs flex items-center gap-1 transition-colors"
                title="Mark all as read"
              >
                <CheckCheck className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={() => setNotificationPanelOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Close panel"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Browser Permission Prompt Banner */}
        {showPermissionBanner && (
          <div className="bg-blue-50 dark:bg-blue-950/40 p-3 border-b border-blue-100 dark:border-blue-900/50 flex items-start gap-2.5 shrink-0">
            <Volume2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0 text-xs">
              <p className="font-semibold text-blue-900 dark:text-blue-200 truncate">Enable Desktop Alerts</p>
              <p className="text-[11px] text-blue-700 dark:text-blue-400 mt-0.5 leading-tight">
                Receive instant browser notifications for critical low-stock and batch expiry warnings.
              </p>
              <button
                onClick={handleRequestBrowserPermission}
                className="mt-1.5 px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold rounded-lg transition-colors"
              >
                Enable Notifications
              </button>
            </div>
          </div>
        )}

        {/* Filter Categories - Single Horizontal Scrollable Row without clipping */}
        <div className="px-3 sm:px-4 py-2.5 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
            {categoryTabs.map((tab) => {
              const isActive = filterCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setFilterCategory(tab.id as any)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs border border-slate-200 dark:border-slate-700 font-bold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.2 rounded-md shrink-0 font-bold ${
                      isActive
                        ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400'
                        : 'bg-slate-200/60 dark:bg-slate-700/60 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Notification List Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2.5 sm:space-y-3">
          {isLoading ? (
            <div className="text-center py-16 space-y-2">
              <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-slate-400">Loading alerts...</p>
            </div>
          ) : filteredNotifications.length === 0 ? (
            <div className="text-center py-16 space-y-3 px-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200">No active alerts found</p>
              <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                {filterCategory === 'all'
                  ? 'Everything looks great! No active stock or expiry issues detected.'
                  : `No ${categoryTabs.find((t) => t.id === filterCategory)?.label || ''} recorded at this time.`}
              </p>
            </div>
          ) : (
            filteredNotifications.map((item) => {
              const isError = item.type === 'error';
              const isWarning = item.type === 'warning';

              return (
                <div
                  key={item.id}
                  className={`p-3 sm:p-3.5 rounded-2xl border transition-all relative ${
                    item.is_read
                      ? 'bg-slate-50/60 dark:bg-slate-800/30 border-slate-200 dark:border-slate-800 opacity-80'
                      : 'bg-white dark:bg-slate-900 border-blue-200 dark:border-blue-900/60 shadow-xs'
                  }`}
                >
                  <div className="flex items-start gap-2.5 sm:gap-3">
                    <div
                      className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                        isError
                          ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400'
                          : isWarning
                          ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400'
                          : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {item.category === 'out_of_stock' || item.category === 'expiry' ? (
                        <AlertTriangle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      ) : item.category === 'sales' ? (
                        <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      ) : (
                        <Package className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-1.5">
                        <h4
                          className={`text-xs font-bold leading-snug ${
                            item.is_read
                              ? 'text-slate-700 dark:text-slate-300'
                              : 'text-slate-900 dark:text-white'
                          }`}
                        >
                          {item.title}
                        </h4>
                        <span className="text-[10px] text-slate-400 shrink-0 font-mono whitespace-nowrap">
                          {formatDateTime(item.created_at)}
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 leading-relaxed break-words">
                        {item.message}
                      </p>

                      {item.action_url && (
                        <div className="mt-2.5 flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/80">
                          <button
                            onClick={() => handleActionClick(item)}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400 transition-colors"
                          >
                            <span>Take Action</span>
                            <ExternalLink className="w-3 h-3" />
                          </button>

                          <button
                            onClick={() => deleteNotification(item.id)}
                            className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 p-1 rounded-md transition-colors"
                            title="Dismiss"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        {notifications.length > 0 && (
          <div className="p-3 sm:p-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex items-center justify-between shrink-0">
            <span className="text-[11px] text-slate-500 font-medium">
              {notifications.length} total alert{notifications.length > 1 ? 's' : ''}
            </span>
            <button
              onClick={clearAll}
              className="text-xs font-bold text-rose-600 hover:text-rose-700 dark:text-rose-400 transition-colors"
            >
              Clear All Alerts
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
