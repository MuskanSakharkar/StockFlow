import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { isSupabaseConfigured } from '../../services/supabase/client';
import { Loader2 } from 'lucide-react';

interface PublicOnlyRouteProps {
  children: React.ReactNode;
}

export const PublicOnlyRoute: React.FC<PublicOnlyRouteProps> = ({ children }) => {
  const { user, currentShop, isLoading, isInitialized } = useAuthStore();

  if (isLoading || !isInitialized) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-3" />
        <p className="text-xs font-semibold text-slate-500">Loading StockFlow...</p>
      </div>
    );
  }

  // If user is already authenticated & verified
  if (user) {
    const isEmailVerified = !isSupabaseConfigured || Boolean(user.email_confirmed_at);
    if (isEmailVerified) {
      if (!currentShop) {
        return <Navigate to="/onboarding" replace />;
      }
      return <Navigate to="/dashboard" replace />;
    }
    // If unverified, allow viewing public login/signup page with verification status prompt
  }

  return <>{children}</>;
};

