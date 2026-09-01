import { createClient, SupabaseClient } from '@supabase/supabase-js';

/**
 * Normalizes and validates the Supabase Project URL.
 * Automatically corrects common mistakes like pasting the Dashboard URL,
 * appending subpaths like /rest/v1, trailing slashes, or missing protocols.
 */
export function normalizeSupabaseUrl(rawUrl: string | undefined): string {
  if (!rawUrl) return '';
  let url = rawUrl.trim().replace(/^['"]|['"]$/g, '');

  // If user pasted the Supabase Dashboard URL: https://supabase.com/dashboard/project/<project-ref>/...
  const dashboardMatch = url.match(/supabase\.com\/dashboard\/project\/([a-z0-9_-]+)/i);
  if (dashboardMatch && dashboardMatch[1]) {
    return `https://${dashboardMatch[1]}.supabase.co`;
  }

  // If user pasted only the project reference (e.g. kfwadrkjud3ixfole63g2p)
  if (/^[a-z0-9_-]{15,30}$/i.test(url)) {
    return `https://${url}.supabase.co`;
  }

  // Ensure https:// protocol if omitted
  if (!/^https?:\/\//i.test(url)) {
    url = `https://${url}`;
  }

  // Strip trailing slashes and API subpaths like /rest/v1, /auth/v1, /storage/v1
  url = url.replace(/\/+$/, '');
  url = url.replace(/\/(rest|auth|graphql|storage)\/v1.*$/i, '');
  url = url.replace(/\/+$/, '');

  return url;
}

/**
 * Normalizes and validates the Supabase Anon / Public API Key.
 */
export function normalizeSupabaseKey(rawKey: string | undefined): string {
  if (!rawKey) return '';
  return rawKey.trim().replace(/^['"]|['"]$/g, '');
}

const rawEnvUrl = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_URL) || '';
const rawEnvKey = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_ANON_KEY) || '';

export const cleanSupabaseUrl = normalizeSupabaseUrl(rawEnvUrl);
export const cleanSupabaseAnonKey = normalizeSupabaseKey(rawEnvKey);

export const isSupabaseConfigured = Boolean(
  cleanSupabaseUrl &&
  cleanSupabaseAnonKey &&
  cleanSupabaseUrl !== 'https://placeholder.supabase.co' &&
  cleanSupabaseUrl !== 'https://your-project.supabase.co' &&
  cleanSupabaseAnonKey !== 'placeholder-anon-key' &&
  cleanSupabaseAnonKey !== 'your-anon-key'
);

let supabaseInstance: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!supabaseInstance) {
    const targetUrl = isSupabaseConfigured ? cleanSupabaseUrl : 'https://placeholder.supabase.co';
    const targetKey = isSupabaseConfigured ? cleanSupabaseAnonKey : 'placeholder-anon-key';

    supabaseInstance = createClient(targetUrl, targetKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return supabaseInstance;
}

export const supabase = getSupabase();

/**
 * Formats auth and database error messages with helpful, actionable guidance.
 */
export function getFriendlyErrorMessage(err: any): string {
  if (!err) return 'An unexpected error occurred. Please try again.';

  const rawMessage = typeof err === 'string' ? err : err.message || err.error_description || String(err);

  // Network & Connection
  if (rawMessage.includes('Failed to fetch') || rawMessage.includes('NetworkError') || rawMessage.includes('net::ERR_')) {
    return 'Unable to connect to the server. Please check your internet connection and try again.';
  }

  // Supabase Configuration
  if (rawMessage.includes('Invalid path specified') || (rawMessage.includes('not found') && rawMessage.includes('auth/v1'))) {
    return 'Invalid Supabase Project URL. Please ensure VITE_SUPABASE_URL is set to your Project URL (https://<project-ref>.supabase.co) from Supabase Dashboard > Project Settings > API, not the dashboard URL.';
  }

  if (rawMessage.includes('Invalid API key') || rawMessage.includes('JWT') || rawMessage.includes('invalid claim')) {
    return 'Invalid Supabase Anon Key. Please check VITE_SUPABASE_ANON_KEY from Supabase Dashboard > Project Settings > API.';
  }

  // Auth Scenarios
  if (rawMessage.includes('User already registered') || rawMessage.includes('already exists')) {
    return 'An account with this email address already exists. Please sign in instead.';
  }

  if (rawMessage.includes('Invalid login credentials')) {
    return 'Invalid email or password. Please verify your credentials and try again.';
  }

  if (rawMessage.includes('Email not confirmed')) {
    return 'Please confirm your email address or check your Supabase Auth settings to disable email confirmation for instant access.';
  }

  if (rawMessage.includes('Password should be at least') || rawMessage.includes('weak_password')) {
    return 'Password is too weak. Please use at least 6 characters with a combination of letters and numbers.';
  }

  if (rawMessage.includes('rate limit') || rawMessage.includes('Too many requests') || rawMessage.includes('429')) {
    return 'Too many attempts. Please wait a moment before trying again.';
  }

  // Database / RLS / Constraint Scenarios
  if (rawMessage.includes('row-level security') || rawMessage.includes('permission denied')) {
    return 'Access permission error. Please verify that you are logged in to the correct shop account.';
  }

  if (rawMessage.includes('duplicate key value') || rawMessage.includes('unique constraint') || rawMessage.includes('23505')) {
    return 'A record with this identifier (SKU, barcode, or invoice number) already exists.';
  }

  if (rawMessage.includes('violates foreign key constraint') || rawMessage.includes('23503')) {
    return 'This operation references an item or category that is no longer available.';
  }

  return rawMessage;
}

