import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Home,
  LayoutDashboard,
  Package,
  ShoppingCart,
  Receipt,
  BarChart3,
  Tags,
  Truck,
  Users,
  FileSpreadsheet,
  Settings,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  LogOut,
  Store,
  User,
  Plus,
  Check,
} from 'lucide-react';
import { StockFlowLogo } from '../ui/StockFlowLogo';
import { useUIStore } from '../../stores/uiStore';
import { useAuthStore } from '../../stores/authStore';
import { cn } from '../../lib/utils';

export const DesktopSidebar: React.FC = () => {
  const { isSidebarCollapsed, toggleSidebar } = useUIStore();
  const { user, profile, currentShop, shops, switchShop, signOut } = useAuthStore();
  const [isShopMenuOpen, setIsShopMenuOpen] = useState(false);
  const navigate = useNavigate();

  const navItems = [
    { label: 'Home', path: '/dashboard', icon: Home },
    { label: 'Inventory', path: '/inventory', icon: Package },
    { label: 'Billing / POS', path: '/billing', icon: ShoppingCart, highlight: true },
    { label: 'Bills & Invoices', path: '/bills', icon: Receipt },
    { label: 'Reports & Analytics', path: '/reports', icon: BarChart3 },
    { label: 'Categories', path: '/categories', icon: Tags },
    { label: 'Suppliers', path: '/suppliers', icon: Truck },
    { label: 'Customers', path: '/customers', icon: Users },
    { label: 'Import / Export', path: '/import-export', icon: FileSpreadsheet },
    { label: 'Settings', path: '/settings', icon: Settings },
  ];

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <aside
      className={cn(
        'hidden lg:flex flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-all duration-300 z-30 h-screen sticky top-0',
        isSidebarCollapsed ? 'w-20' : 'w-64'
      )}
    >
      {/* Brand Header */}
      <div className="flex items-center justify-between px-5 h-16 border-b border-slate-100 dark:border-slate-800 shrink-0">
        <NavLink to="/dashboard" className="flex items-center gap-2 overflow-hidden">
          <StockFlowLogo size="sm" showText={!isSidebarCollapsed} />
        </NavLink>
        <button
          onClick={toggleSidebar}
          className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isSidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Active Shop Badge / Switcher */}
      <div className="p-3 relative">
        <button
          type="button"
          onClick={() => !isSidebarCollapsed && setIsShopMenuOpen(!isShopMenuOpen)}
          className={cn(
            'w-full flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 transition-all text-left hover:bg-slate-100 dark:hover:bg-slate-800',
            isSidebarCollapsed && 'justify-center p-2 cursor-default'
          )}
        >
          {currentShop?.logo_url ? (
            <img
              src={currentShop.logo_url}
              alt={currentShop.name || 'Store Logo'}
              className="w-8 h-8 rounded-lg object-contain bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-0.5 shrink-0 shadow-2xs"
              onError={(e) => {
                (e.currentTarget as HTMLElement).style.display = 'none';
                const fb = e.currentTarget.nextElementSibling as HTMLElement;
                if (fb) fb.style.display = 'flex';
              }}
            />
          ) : null}
          <div
            className={cn(
              'w-8 h-8 rounded-lg bg-blue-600/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 items-center justify-center shrink-0',
              currentShop?.logo_url ? 'hidden' : 'flex'
            )}
          >
            <Store className="w-4 h-4" />
          </div>
          {!isSidebarCollapsed && (
            <>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {currentShop?.name || 'StockFlow Retail'}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate capitalize">
                  {currentShop?.business_type?.replace('_', ' ') || 'Local Store'}
                </div>
              </div>
              {shops.length > 1 && (
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              )}
            </>
          )}
        </button>

        {/* Shop Switch Dropdown */}
        {isShopMenuOpen && !isSidebarCollapsed && (
          <div className="absolute top-full left-3 right-3 mt-1 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xl z-50 p-1.5 space-y-1 animate-in fade-in zoom-in-95">
            <div className="px-2.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Your Stores
            </div>
            {shops.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  switchShop(s.id);
                  setIsShopMenuOpen(false);
                }}
                className={cn(
                  'w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium text-left transition-colors',
                  s.id === currentShop?.id
                    ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-bold'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                )}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {s.logo_url ? (
                    <img
                      src={s.logo_url}
                      alt={s.name}
                      className="w-5 h-5 rounded object-contain bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-0.5 shrink-0"
                      onError={(e) => {
                        (e.currentTarget as HTMLElement).style.display = 'none';
                      }}
                    />
                  ) : (
                    <Store className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  )}
                  <span className="truncate">{s.name}</span>
                </div>
                {s.id === currentShop?.id && <Check className="w-3.5 h-3.5 shrink-0 ml-1.5" />}
              </button>
            ))}
            <div className="pt-1 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setIsShopMenuOpen(false);
                  navigate('/onboarding');
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Another Shop</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Navigation List */}
      <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all group',
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white',
                  isSidebarCollapsed && 'justify-center px-0'
                )
              }
              title={isSidebarCollapsed ? item.label : undefined}
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={cn(
                      'w-5 h-5 shrink-0 transition-transform group-hover:scale-105',
                      isActive ? 'text-white' : item.highlight ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'
                    )}
                  />
                  {!isSidebarCollapsed && <span className="truncate">{item.label}</span>}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom User Profile & Sign Out */}
      <div className="p-3 border-t border-slate-100 dark:border-slate-800 shrink-0">
        <div
          className={cn(
            'flex items-center gap-3 p-2 rounded-xl bg-slate-50/50 dark:bg-slate-800/40',
            isSidebarCollapsed && 'justify-center'
          )}
        >
          <NavLink
            to="/profile"
            className="flex items-center gap-3 min-w-0 flex-1 hover:opacity-80 transition-opacity"
            title="View Profile"
          >
            <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center font-bold text-xs shrink-0">
              <User className="w-4 h-4" />
            </div>
            {!isSidebarCollapsed && (
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                  {profile?.full_name || user?.email?.split('@')[0] || 'Store Owner'}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  {user?.email || 'admin@stockflow.app'}
                </div>
              </div>
            )}
          </NavLink>
          {!isSidebarCollapsed && (
            <button
              onClick={handleLogout}
              className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
};
