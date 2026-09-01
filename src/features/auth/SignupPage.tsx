import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Mail,
  Lock,
  UserPlus,
  ArrowLeft,
  ShieldAlert,
  CheckCircle2,
  RefreshCw,
  Clock,
  Sparkles,
} from 'lucide-react';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAuthStore } from '../../stores/authStore';
import { useUIStore } from '../../stores/uiStore';
import { isSupabaseConfigured, supabase, getFriendlyErrorMessage } from '../../services/supabase/client';

const signupSchema = z
  .object({
    email: z.string().email('Please enter a valid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string().min(6, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type SignupFormData = z.infer<typeof signupSchema>;

export const SignupPage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const { user, setUser, setPendingVerificationEmail, fetchUserData } = useAuthStore();
  const { addToast } = useUIStore();
  const navigate = useNavigate();

  // Cooldown countdown
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Reactive listener: if user verifies email in another tab or via link
  useEffect(() => {
    if (user?.email_confirmed_at) {
      addToast({
        type: 'success',
        title: 'Email Verified!',
        message: 'Your email has been confirmed. Proceeding to shop setup...',
      });
      navigate('/onboarding', { replace: true });
    }
  }, [user?.email_confirmed_at, navigate, addToast]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const handleResendVerification = async () => {
    if (!submittedEmail || resendCooldown > 0 || isResending) return;

    setIsResending(true);
    setAuthError(null);

    try {
      if (isSupabaseConfigured) {
        const { error } = await supabase.auth.resend({
          type: 'signup',
          email: submittedEmail,
          options: {
            emailRedirectTo: `${window.location.origin}/onboarding`,
          },
        });

        if (error) throw error;
      }

      setResendCooldown(30);
      addToast({
        type: 'success',
        title: 'Verification Email Sent',
        message: `A fresh confirmation link has been sent to ${submittedEmail}.`,
      });
    } catch (err: any) {
      console.error('Resend verification error:', err);
      const friendly = getFriendlyErrorMessage(err);
      addToast({
        type: 'error',
        title: 'Resend Failed',
        message: friendly,
      });
    } finally {
      setIsResending(false);
    }
  };

  const onSubmit = async (data: SignupFormData) => {
    setIsLoading(true);
    setAuthError(null);

    try {
      if (!isSupabaseConfigured) {
        // Fallback demo signup
        const mockUser = {
          id: `user-${Date.now()}`,
          email: data.email,
          email_confirmed_at: new Date().toISOString(),
        };
        setUser(mockUser);
        addToast({
          type: 'success',
          title: 'Account created!',
          message: 'Now set up your shop profile to continue.',
        });
        navigate('/onboarding');
        return;
      }

      // Real Supabase Auth SignUp
      const { data: authData, error } = await supabase.auth.signUp({
        email: data.email.trim(),
        password: data.password,
        options: {
          data: {
            full_name: data.email.split('@')[0],
          },
          emailRedirectTo: `${window.location.origin}/onboarding`,
        },
      });

      if (error) throw error;

      // In Supabase, if user already exists with email confirmations on, identities is empty array
      if (authData.user && authData.user.identities && authData.user.identities.length === 0) {
        throw new Error('An account with this email address already exists. Please sign in instead.');
      }

      if (authData.user) {
        const isConfirmed = Boolean(
          authData.user.email_confirmed_at ||
          (authData.user as any).confirmed_at ||
          authData.session
        );

        const registeredUser = {
          id: authData.user.id,
          email: authData.user.email || data.email,
          email_confirmed_at: authData.user.email_confirmed_at || (authData.user as any).confirmed_at || null,
        };

        setUser(registeredUser);
        setPendingVerificationEmail(data.email.trim());

        if (isConfirmed) {
          // If email is already confirmed or confirmations are disabled
          await fetchUserData(authData.user.id);
          addToast({
            type: 'success',
            title: 'Account Created Successfully!',
            message: 'Please configure your shop profile to get started.',
          });
          navigate('/onboarding');
        } else {
          // Stay on signup page and display the professional "Check your inbox" card
          setSubmittedEmail(data.email.trim());
          addToast({
            type: 'info',
            title: 'Verification Email Sent',
            message: `Please check ${data.email} to confirm your account.`,
          });
        }
      }
    } catch (err: any) {
      console.error('Signup error:', err);
      setAuthError(getFriendlyErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  // If email confirmation is required and account was created
  if (submittedEmail) {
    return (
      <AuthLayout
        title="Check Your Inbox"
        subtitle="Verification link sent to complete your account setup"
        showBackButton={true}
        backTo="/login"
      >
        <div className="space-y-5">
          {/* Success Status Banner */}
          <div className="p-4 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-center space-y-2">
            <div className="w-10 h-10 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-900/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-emerald-950 dark:text-emerald-200">
              Account created successfully!
            </h3>
            <p className="text-xs text-emerald-800 dark:text-emerald-300">
              We&apos;ve sent a verification email to:
            </p>
            <div className="inline-flex items-center gap-1.5 font-bold text-xs sm:text-sm text-slate-900 dark:text-white bg-white dark:bg-slate-900 px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800 shadow-xs max-w-full break-all">
              <Mail className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
              {submittedEmail}
            </div>
          </div>

          {/* Action Instruction Box */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 text-xs text-slate-600 dark:text-slate-300 space-y-2">
            <p className="font-medium text-slate-700 dark:text-slate-200">
              Please check your inbox and click the confirmation link to verify your email before setting up your shop.
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Once clicked, StockFlow will automatically detect your verified status and open the Shop Setup screen.
            </p>
          </div>

          {/* Resend Verification Email Button */}
          <div className="space-y-2">
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="w-full text-xs font-bold"
              onClick={handleResendVerification}
              isLoading={isResending}
              disabled={resendCooldown > 0 || isResending}
              leftIcon={
                <RefreshCw
                  className={`w-3.5 h-3.5 text-blue-600 dark:text-blue-400 ${
                    isResending ? 'animate-spin' : ''
                  }`}
                />
              }
            >
              {resendCooldown > 0
                ? `Resend verification email in ${resendCooldown}s`
                : 'Resend verification email'}
            </Button>

            <button
              type="button"
              onClick={() => {
                setSubmittedEmail(null);
                setAuthError(null);
              }}
              className="w-full py-2 text-center text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 font-medium transition-colors"
            >
              Use a different email address
            </button>
          </div>

          {/* Back to Login */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-center text-xs text-slate-600 dark:text-slate-400">
            <Link
              to="/login"
              className="font-bold text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 inline-flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Sign In
            </Link>
          </div>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Create StockFlow Account"
      subtitle="Start managing your inventory, POS billing, and store operations"
      showBackButton={true}
      backTo="/login"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {authError && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-300 animate-in fade-in">
            <ShieldAlert className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
            <div className="flex-1">{authError}</div>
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

        <Input
          label="Password"
          type="password"
          autoComplete="new-password"
          placeholder="•••••••• (Min 6 characters)"
          leftIcon={<Lock className="w-4 h-4" />}
          error={errors.password?.message}
          {...register('password')}
        />

        <Input
          label="Confirm Password"
          type="password"
          autoComplete="new-password"
          placeholder="••••••••"
          leftIcon={<Lock className="w-4 h-4" />}
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />

        <Button
          type="submit"
          className="w-full mt-2"
          size="lg"
          isLoading={isLoading}
          rightIcon={<UserPlus className="w-4 h-4 ml-1" />}
        >
          Create Account &amp; Next
        </Button>

        <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 text-center text-xs text-slate-600 dark:text-slate-400">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-bold text-blue-600 dark:text-blue-400 hover:underline ml-1 inline-flex items-center gap-0.5"
          >
            <ArrowLeft className="w-3 h-3" />
            Sign in
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
};

