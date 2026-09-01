import React, { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from '../../components/layout/AppLayout';
import { ProtectedRoute } from '../../components/auth/ProtectedRoute';
import { PublicOnlyRoute } from '../../components/auth/PublicOnlyRoute';
import { useAuthStore } from '../../stores/authStore';

// Features
import { LoginPage } from '../../features/auth/LoginPage';
import { SignupPage } from '../../features/auth/SignupPage';
import { ForgotPasswordPage } from '../../features/auth/ForgotPasswordPage';
import { OnboardingPage } from '../../features/onboarding/OnboardingPage';
import { DashboardPage } from '../../features/dashboard/DashboardPage';
import { InventoryPage } from '../../features/inventory/InventoryPage';
import { BillingPage } from '../../features/billing/BillingPage';
import { BillsPage } from '../../features/bills/BillsPage';
import { ReportsPage } from '../../features/reports/ReportsPage';
import { CategoriesPage } from '../../features/categories/CategoriesPage';
import { SuppliersPage } from '../../features/suppliers/SuppliersPage';
import { CustomersPage } from '../../features/customers/CustomersPage';
import { ImportExportPage } from '../../features/import-export/ImportExportPage';
import { SettingsPage } from '../../features/settings/SettingsPage';
import { ProfilePage } from '../../features/profile/ProfilePage';

export const AppRouter: React.FC = () => {
  const { initialize } = useAuthStore();

  useEffect(() => {
    initialize();
  }, [initialize]);

  return (
    <Routes>
      {/* Public Auth Routes */}
      <Route
        path="/login"
        element={
          <PublicOnlyRoute>
            <LoginPage />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/signup"
        element={
          <PublicOnlyRoute>
            <SignupPage />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/forgot-password"
        element={
          <PublicOnlyRoute>
            <ForgotPasswordPage />
          </PublicOnlyRoute>
        }
      />

      {/* Onboarding Route (Requires Authenticated & Email Verified Session, but not finished shop) */}
      <Route
        path="/onboarding"
        element={
          <ProtectedRoute requireShop={false}>
            <OnboardingPage />
          </ProtectedRoute>
        }
      />

      {/* Protected App Shell */}
      <Route
        path="/"
        element={
          <ProtectedRoute requireShop={true}>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="inventory" element={<InventoryPage />} />
        <Route path="inventory/:id" element={<InventoryPage />} />
        <Route path="billing" element={<BillingPage />} />
        <Route path="bills" element={<BillsPage />} />
        <Route path="bills/:id" element={<BillsPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="categories" element={<CategoriesPage />} />
        <Route path="suppliers" element={<SuppliersPage />} />
        <Route path="customers" element={<CustomersPage />} />
        <Route path="import-export" element={<ImportExportPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>

      {/* Catch-all fallback */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};
