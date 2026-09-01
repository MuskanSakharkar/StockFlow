import { create } from 'zustand';
import { UserProfile, Shop } from '../types';
import { supabase, isSupabaseConfigured } from '../services/supabase/client';

interface AuthState {
  user: { id: string; email: string; email_confirmed_at?: string | null } | null;
  pendingVerificationEmail: string | null;
  profile: UserProfile | null;
  currentShop: Shop | null;
  shops: Shop[];
  isLoading: boolean;
  isInitialized: boolean;
  error: string | null;

  // Actions
  setUser: (user: { id: string; email: string; email_confirmed_at?: string | null } | null) => void;
  setPendingVerificationEmail: (email: string | null) => void;
  setProfile: (profile: UserProfile | null) => void;
  setCurrentShop: (shop: Shop | null) => void;
  setShops: (shops: Shop[]) => void;
  setLoading: (isLoading: boolean) => void;
  setError: (error: string | null) => void;
  initialize: () => Promise<void>;
  fetchUserData: (userId: string, targetShopId?: string) => Promise<void>;
  switchShop: (shopId: string) => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<boolean>;
  updateCurrentShop: (updates: Partial<Shop>) => Promise<boolean>;
  signOut: () => Promise<void>;
}

let authSubscriptionRegistered = false;

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  pendingVerificationEmail: null,
  profile: null,
  currentShop: null,
  shops: [],
  isLoading: true,
  isInitialized: false,
  error: null,

  setUser: (user) => set({ user }),
  setPendingVerificationEmail: (pendingVerificationEmail) => set({ pendingVerificationEmail }),
  setProfile: (profile) => set({ profile }),
  setCurrentShop: (currentShop) => set({ currentShop }),
  setShops: (shops) => set({ shops }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),

  fetchUserData: async (userId: string, targetShopId?: string) => {
    try {
      if (!isSupabaseConfigured) return;

      // 1. Fetch profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (profile) {
        set({ profile });
      }

      // 2. Fetch user's shops
      const { data: shops } = await supabase
        .from('shops')
        .select('*')
        .eq('owner_id', userId)
        .order('created_at', { ascending: true });

      const loadedShops: Shop[] = (shops as Shop[]) || [];
      const hydratedShops = loadedShops.map((shop) => {
        try {
          const cachedOverlay = localStorage.getItem(`stockflow_shop_overlay_${shop.id}`);
          if (cachedOverlay) {
            const parsed = JSON.parse(cachedOverlay);
            return { ...shop, ...parsed };
          }
        } catch {
          // ignore
        }
        return shop;
      });

      set({ shops: hydratedShops });

      // Determine active shop
      const preferredShopId = targetShopId || profile?.current_shop_id;
      let activeShop: Shop | null = null;

      if (hydratedShops.length > 0) {
        activeShop = hydratedShops.find((s) => s.id === preferredShopId) || hydratedShops[0];
      }

      set({ currentShop: activeShop });
    } catch (err: any) {
      console.error('Failed to fetch user and shop records:', err);
    }
  },

  switchShop: async (shopId: string) => {
    const { shops, user, profile } = get();
    const targetShop = shops.find((s) => s.id === shopId);
    if (!targetShop) return;

    set({ currentShop: targetShop });

    if (user && isSupabaseConfigured) {
      try {
        await supabase
          .from('profiles')
          .update({ current_shop_id: shopId, updated_at: new Date().toISOString() })
          .eq('id', user.id);

        if (profile) {
          set({ profile: { ...profile, current_shop_id: shopId } });
        }
      } catch (err) {
        console.error('Failed to persist active shop preference:', err);
      }
    }
  },

  updateProfile: async (updates: Partial<UserProfile>) => {
    const { user, profile } = get();
    if (!user) return false;

    try {
      if (isSupabaseConfigured) {
        const { error } = await supabase
          .from('profiles')
          .update({ ...updates, updated_at: new Date().toISOString() })
          .eq('id', user.id);

        if (error) throw error;
      }

      if (profile) {
        set({ profile: { ...profile, ...updates } });
      }
      return true;
    } catch (err: any) {
      console.error('Failed to update user profile:', err);
      set({ error: err.message });
      return false;
    }
  },

  updateCurrentShop: async (updates: Partial<Shop>) => {
    const { currentShop, shops } = get();
    if (!currentShop) return false;

    try {
      if (isSupabaseConfigured) {
        // Attempt update with all provided fields. If PostgREST reports un-migrated columns (PGRST204),
        // strip missing columns and retry so the existing columns in Supabase are updated safely.
        const payload: Record<string, any> = { ...updates, updated_at: new Date().toISOString() };
        let updateSuccess = false;
        let lastError: any = null;

        for (let attempt = 0; attempt < 12; attempt++) {
          const { error } = await supabase
            .from('shops')
            .update(payload)
            .eq('id', currentShop.id);

          if (!error) {
            updateSuccess = true;
            break;
          }

          lastError = error;
          if (error.code === 'PGRST204' || error.message?.includes('schema cache')) {
            const colMatch = error.message.match(/Could not find the '([^']+)' column/);
            if (colMatch && colMatch[1] && payload[colMatch[1]] !== undefined) {
              console.warn(`Column '${colMatch[1]}' not in database schema cache. Stripping from Supabase payload.`);
              delete payload[colMatch[1]];
              continue;
            }
          }
          break;
        }

        if (!updateSuccess && lastError) {
          throw lastError;
        }
      }

      // Merge and persist to state and local storage overlay for 100% resilience across page reloads
      const updated = { ...currentShop, ...updates };
      try {
        localStorage.setItem(`stockflow_shop_overlay_${currentShop.id}`, JSON.stringify(updated));
      } catch (e) {
        // ignore
      }

      set({
        currentShop: updated,
        shops: shops.map((s) => (s.id === currentShop.id ? updated : s)),
      });
      return true;
    } catch (err: any) {
      console.error('Failed to update shop details:', err);
      set({ error: err.message });
      return false;
    }
  },

  initialize: async () => {
    try {
      set({ isLoading: true, error: null });

      if (!isSupabaseConfigured) {
        // Fallback demo/initialization mode when Supabase credentials are not yet entered
        set({
          isLoading: false,
          isInitialized: true,
        });
        return;
      }

      // Check current session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;

      if (session?.user) {
        const user = {
          id: session.user.id,
          email: session.user.email || '',
          email_confirmed_at: session.user.email_confirmed_at || (session.user as any).confirmed_at || null,
        };
        set({ user });
        if (user.email_confirmed_at) {
          await get().fetchUserData(user.id);
        }
      } else {
        set({ user: null, profile: null, currentShop: null, shops: [] });
      }

      // Register reactive auth listener once
      if (!authSubscriptionRegistered) {
        authSubscriptionRegistered = true;
        supabase.auth.onAuthStateChange(async (event, session) => {
          if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
            if (session?.user) {
              const currentUser = {
                id: session.user.id,
                email: session.user.email || '',
                email_confirmed_at: session.user.email_confirmed_at || (session.user as any).confirmed_at || null,
              };
              set({ user: currentUser });
              if (currentUser.email_confirmed_at) {
                await get().fetchUserData(currentUser.id);
              }
            }
          } else if (event === 'SIGNED_OUT') {
            set({ user: null, profile: null, currentShop: null, shops: [] });
          }
        });
      }
    } catch (err: any) {
      console.error('Auth initialization error:', err);
      set({ error: err?.message || 'Failed to initialize session' });
    } finally {
      set({ isLoading: false, isInitialized: true });
    }
  },

  signOut: async () => {
    try {
      set({ isLoading: true });
      if (isSupabaseConfigured) {
        await supabase.auth.signOut();
      }
      set({
        user: null,
        profile: null,
        currentShop: null,
        shops: [],
        isLoading: false,
      });
    } catch (err: any) {
      console.error('Sign out error:', err);
      set({ error: err?.message || 'Error signing out', isLoading: false });
    }
  },
}));

