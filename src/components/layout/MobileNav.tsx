import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Home,
  LayoutDashboard,
  Package,
  ShoppingCart,
  Receipt,
  Menu,
  X,
  BarChart3,
  Tags,
  Truck,
  Users,
  FileSpreadsheet,
  Settings,
  User,
  LogOut,
  Store,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { StockFlowLogo } from '../ui/StockFlowLogo';
import { cn } from '../../lib/utils';

export const MobileNav: React.FC = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { currentShop, user, profile, signOut } = useAuthStore();
  const navigate = useNavigate();

  const mainTabs = [
    { label: 'Home', path: '/dashboard', icon: Home },
    { label: 'Inventory', path: '/inventory', icon: Package },
    { label: 'Billing', path: '/billing', icon: ShoppingCart, highlight: true },
    { label: 'Bills', path: '/bills', icon: Receipt },
  ];

  const drawerItems = [
    { label: 'Reports & Analytics', path: '/reports', icon: BarChart3 },
    { label: 'Categories', path: '/categories', icon: Tags },
    { label: 'Suppliers', path: '/suppliers', icon: Truck },
    { label: 'Customers', path: '/customers', icon: Users },
    { label: 'Import / Export', path: '/import-export', icon: FileSpreadsheet },
    { label: 'Settings', path: '/settings', icon: Settings },
    { label: 'My Profile', path: '/profile', icon: User },
  ];

  const handleLogout = async () => {
    setIsMenuOpen(false);
    await signOut();
    navigate('/login');
  };

  return (
    <>
      {/* Fixed Bottom Navigation Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe">
        <div className="grid grid-cols-5 h-16 items-center px-1">
          {mainTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.path}
                to={tab.path}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center justify-center h-full py-1 text-[11px] font-medium transition-colors relative',
                    isActive
                      ? 'text-blue-600 dark:text-blue-400 font-semibold'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {tab.highlight ? (
                      <div className="w-10 h-10 -mt-5 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-600/30 border-2 border-white dark:border-slate-900">
                        <Icon className="w-5 h-5" />
                      </div>
                    ) : (
                      <Icon className={cn('w-5 h-5 mb-0.5', isActive && 'stroke-[2.5]')} />
                    )}
                    <span className={cn(tab.highlight && 'mt-0.5 text-[10px]')}>{tab.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}

          {/* More Menu Drawer Trigger */}
          <button
            onClick={() => setIsMenuOpen(true)}
            className={cn(
              'flex flex-col items-center justify-center h-full py-1 text-[11px] font-medium transition-colors',
              isMenuOpen
                ? 'text-blue-600 dark:text-blue-400'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            )}
          >
            <Menu className="w-5 h-5 mb-0.5" />
            <span>More</span>
          </button>
        </div>
      </div>

      {/* Slide-over More Drawer */}
      {isMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity animate-in fade-in"
            onClick={() => setIsMenuOpen(false)}
          />

          {/* Drawer content */}
          <div className="relative ml-auto w-4/5 max-w-xs bg-white dark:bg-slate-900 h-full shadow-2xl flex flex-col z-10 animate-in slide-in-from-right duration-200">
            <div className="flex items-center justify-between px-4 pb-4 pt-[max(1rem,calc(env(safe-area-inset-top,0px)+0.75rem))] border-b border-slate-100 dark:border-slate-800 shrink-0">
              <StockFlowLogo size="sm" />
              <button
                onClick={() => setIsMenuOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Shop summary in drawer */}
            <div className="p-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60">
                {currentShop?.logo_url ? (
                  <img
                    src={currentShop.logo_url}
                    alt={currentShop.name || 'Store Logo'}
                    className="w-9 h-9 rounded-lg object-contain bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-0.5 shrink-0 shadow-2xs"
                    onError={(e) => {
                      (e.currentTarget as HTMLElement).style.display = 'none';
                      const fb = e.currentTarget.nextElementSibling as HTMLElement;
                      if (fb) fb.style.display = 'flex';
                    }}
                  />
                ) : null}
                <div
                  className={cn(
                    'w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 items-center justify-center shrink-0',
                    currentShop?.logo_url ? 'hidden' : 'flex'
                  )}
                >
                  <Store className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {currentShop?.name || 'StockFlow Store'}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate capitalize">
                    {currentShop?.business_type?.replace('_', ' ') || 'Retail & POS'}
                  </div>
                </div>
              </div>
            </div>

            {/* Links */}
            <div className="flex-1 p-3 space-y-1 overflow-y-auto">
              <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Management & Tools
              </div>
              {drawerItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={() => setIsMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-blue-600 text-white font-semibold'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      )
                    }
                  >
                    <Icon className="w-5 h-5" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>

            {/* Footer Sign Out */}
            <div className="p-4 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <div className="min-w-0 flex-1 pr-2">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                    {profile?.full_name || user?.email?.split('@')[0] || 'Store Owner'}
                  </div>
                  <div className="text-[10px] text-slate-500 truncate">{user?.email}</div>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
