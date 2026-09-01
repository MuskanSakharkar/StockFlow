import React from 'react';
import { Outlet } from 'react-router-dom';
import { DesktopSidebar } from './DesktopSidebar';
import { MobileNav } from './MobileNav';
import { Header } from './Header';
import { ToastContainer } from '../ui/ToastContainer';
import { GlobalSearchModal } from './GlobalSearchModal';
import { BarcodeScannerModal } from '../barcode/BarcodeScannerModal';
import { NotificationDrawer } from '../notifications/NotificationDrawer';

export const AppLayout: React.FC = () => {
  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans">
      {/* Desktop Left Sidebar */}
      <DesktopSidebar />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        {/* Top Header */}
        <Header />

        {/* Dynamic Route View */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto animate-in fade-in duration-200">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <MobileNav />

      {/* Global Modals & Notifications */}
      <GlobalSearchModal />
      <BarcodeScannerModal />
      <NotificationDrawer />
      <ToastContainer />
    </div>
  );
};

