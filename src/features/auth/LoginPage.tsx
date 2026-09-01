import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Mail, Lock, LogIn, ArrowRight, Store, ShieldAlert } from 'lucide-react';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAuthStore } from '../../stores/authStore';
import { useUIStore } from '../../stores/uiStore';
import { isSupabaseConfigured, supabase, getFriendlyErrorMessage } from '../../services/supabase/client';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginFormData = z.infer<typeof loginSchema>;

export const LoginPage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const { user, setUser, setProfile, setCurrentShop, setShops, fetchUserData, setPendingVerificationEmail } = useAuthStore();
  const { addToast } = useUIStore();
  const navigate = useNavigate();
  const location = useLocation();

  const from = (location.state as any)?.from?.pathname || '/dashboard';

  // Check if routed with unverified state
  useEffect(() => {
    if ((location.state as any)?.unverified && (location.state as any)?.email) {
      setUnverifiedEmail((location.state as any).email);
    }
  }, [location.state]);

  // Reactive listener: if user verifies email in another tab or via link
  useEffect(() => {
    if (user?.email_confirmed_at) {
      addToast({
        type: 'success',
        title: 'Email Verified!',
        message: 'Your email has been confirmed. Welcome to StockFlow!',
      });
      const userShops = useAuthStore.getState().shops;
      if (userShops && userShops.length > 0) {
        navigate('/dashboard', { replace: true });
      } else {
        navigate('/onboarding', { replace: true });
      }
    }
  }, [user?.email_confirmed_at, navigate, addToast]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: (location.state as any)?.email || '',
      password: '',
    },
  });

  const handleResendFromLogin = async () => {
    const targetEmail = unverifiedEmail || getValues('email').trim();
    if (!targetEmail) {
      addToast({
        type: 'error',
        title: 'Email Required',
        message: 'Please enter your email address to resend confirmation.',
      });
      return;
    }

    setIsResending(true);
    try {
      if (isSupabaseConfigured) {
        const { error } = await supabase.auth.resend({
          type: 'signup',
          email: targetEmail,
          options: {
            emailRedirectTo: `${window.location.origin}/onboarding`,
          },
        });
        if (error) throw error;
      }
      setResendCooldown(30);
      addToast({
        type: 'success',
        title: 'Verification Link Sent',
        message: `A fresh confirmation email has been sent to ${targetEmail}.`,
      });
    } catch (err: any) {
      console.error('Resend error:', err);
      addToast({
        type: 'error',
        title: 'Resend Failed',
        message: getFriendlyErrorMessage(err),
      });
    } finally {
      setIsResending(false);
    }
  };

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true);
    setAuthError(null);
    setUnverifiedEmail(null);

    try {
      if (!isSupabaseConfigured) {
        // Fallback demo login when credentials not yet set in .env
        const mockUser = {
          id: 'demo-user-1',
          email: data.email,
          email_confirmed_at: new Date().toISOString(),
        };
        setUser(mockUser);
        setProfile({
          id: mockUser.id,
          email: mockUser.email,
          full_name: data.email.split('@')[0],
          phone: '+91 9876543210',
          avatar_url: null,
          current_shop_id: 'demo-shop-1',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
        let demoShop = {
          id: 'demo-shop-1',
          owner_id: mockUser.id,
          name: 'StockFlow Supermarket & General Store',
          business_type: 'supermarket' as const,
          owner_name: data.email.split('@')[0],
          phone: '+91 9876543210',
          email: data.email,
          address: 'MG Road, Retail Hub, Bengaluru, Karnataka - 560001',
          gstin: '29ABCDE1234F1Z5',
          logo_url: null,
          currency: 'INR',
          currency_symbol: '₹',
          default_gst_percent: 18,
          invoice_prefix: 'SF',
          invoice_terms: 'Payment is due within 15 days. Goods once sold will only be exchanged as per store policy.',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        try {
          const cachedOverlay = localStorage.getItem('stockflow_shop_overlay_demo-shop-1');
          if (cachedOverlay) {
            demoShop = { ...demoShop, ...JSON.parse(cachedOverlay) };
          }
        } catch {
          // ignore
        }

        setShops([demoShop]);
        setCurrentShop(demoShop);

        addToast({
          type: 'success',
          title: 'Welcome back!',
          message: `Logged in as ${data.email}`,
        });
        navigate(from, { replace: true });
        return;
      }

      // Real Supabase Authentication
      const { data: authData, error } = await supabase.auth.signInWithPassword({
        email: data.email.trim(),
        password: data.password,
      });

      if (error) {
        const errorMsg = error.message || '';
        if (errorMsg.toLowerCase().includes('email not confirmed') || errorMsg.toLowerCase().includes('not confirmed')) {
          setUnverifiedEmail(data.email.trim());
          setPendingVerificationEmail(data.email.trim());
          return;
        }
        throw error;
      }

      if (authData.user) {
        const isConfirmed = Boolean(
          authData.user.email_confirmed_at ||
          (authData.user as any).confirmed_at
        );

        if (!isConfirmed) {
          setUnverifiedEmail(data.email.trim());
          setPendingVerificationEmail(data.email.trim());
          return;
        }

        setUser({
          id: authData.user.id,
          email: authData.user.email || '',
          email_confirmed_at: authData.user.email_confirmed_at || (authData.user as any).confirmed_at || null,
        });
        
        await fetchUserData(authData.user.id);
        const userShops = useAuthStore.getState().shops;

        if (userShops && userShops.length > 0) {
          navigate(from, { replace: true });
        } else {
          navigate('/onboarding', { replace: true });
        }

        addToast({
          type: 'success',
          title: 'Welcome back!',
          message: 'Logged into StockFlow successfully.',
        });
      }
    } catch (err: any) {
      console.error('Login error:', err);
      const friendly = getFriendlyErrorMessage(err);
      if (friendly.toLowerCase().includes('email not confirmed') || friendly.toLowerCase().includes('not confirmed')) {
        setUnverifiedEmail(data.email.trim());
        setPendingVerificationEmail(data.email.trim());
      } else {
        setAuthError(friendly);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Sign in to StockFlow"
      subtitle="Access your inventory, POS billing, and business dashboard"
      showBackButton={true}
      backTo="/"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {authError && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-300 animate-in fade-in">
            <ShieldAlert className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
            <div className="flex-1">{authError}</div>
          </div>
        )}

        {unverifiedEmail && (
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 space-y-3 text-xs text-amber-800 dark:text-amber-200 animate-in fade-in">
            <div className="flex items-start gap-2.5">
              <Mail className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
              <div className="flex-1">
                <p className="font-bold text-sm text-amber-950 dark:text-amber-100">
                  Please verify your email before continuing.
                </p>
                <p className="mt-1 text-amber-800 dark:text-amber-300 leading-relaxed">
                  We&apos;ve sent a verification email to{' '}
                  <span className="font-bold underline decoration-amber-400">{unverifiedEmail}</span>.
                  Please check your inbox and click the confirmation link to activate your store account.
                </p>
              </div>
            </div>
            <div className="pt-2 border-t border-amber-200/60 dark:border-amber-800/40">
              <Button
                type="button"
                size="sm"
                variant="outline"
                isLoading={isResending}
                disabled={resendCooldown > 0 || isResending}
                onClick={handleResendFromLogin}
                className="w-full text-xs font-bold justify-center"
              >
                {resendCooldown > 0
                  ? `Resend verification email in ${resendCooldown}s`
                  : 'Resend verification email'}
              </Button>
            </div>
          </div>
        )}

        {!isSupabaseConfigured && (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-amber-800 dark:text-amber-300 text-xs">
            <span className="font-bold">Setup Notice:</span> Provide your Supabase URL & Key in .env. You can log in directly with any email to test the interface.
          </div>
        )}

        <Input
          label="Email Address"
          type="email"
          autoComplete="email"
          placeholder="owner@yourshop.com"
          leftIcon={<Mail className="w-4 h-4" />}
          error={errors.email?.message}
          {...register('email')}
        />

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <Input
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            leftIcon={<Lock className="w-4 h-4" />}
            error={errors.password?.message}
            {...register('password')}
          />
        </div>

        <Button
          type="submit"
          className="w-full mt-2"
          size="lg"
          isLoading={isLoading}
          rightIcon={<LogIn className="w-4 h-4 ml-1" />}
        >
          Sign In to Shop
        </Button>

        <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 text-center text-xs text-slate-600 dark:text-slate-400">
          Don&apos;t have a shop account yet?{' '}
          <Link
            to="/signup"
            className="font-bold text-blue-600 dark:text-blue-400 hover:underline ml-1 inline-flex items-center gap-0.5"
          >
            Create Account
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
};
