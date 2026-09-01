import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { isSupabaseConfigured } from '../../services/supabase/client';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireShop?: boolean;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requireShop = true,
}) => {
  const { user, currentShop, isLoading, isInitialized } = useAuthStore();
  const location = useLocation();

  if (isLoading || !isInitialized) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-3" />
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Loading StockFlow...
        </p>
      </div>
    );
  }

  // If not authenticated, redirect to /login
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If authenticated with Supabase, verify that email is confirmed
  const isEmailVerified = !isSupabaseConfigured || Boolean(user.email_confirmed_at);
  if (!isEmailVerified) {
    return (
      <Navigate
        to="/login"
        state={{
          from: location,
          unverified: true,
          email: user.email,
          reason: 'unverified_email',
        }}
        replace
      />
    );
  }

  // If authenticated & email verified, but no shop setup yet and requireShop is true, redirect to /onboarding
  if (requireShop && !currentShop) {
    return <Navigate to="/onboarding" replace />;
  }

  return <>{children}</>;
};

