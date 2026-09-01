import { supabase, isSupabaseConfigured } from './client';
import { Customer } from '../../types';

export const customersService = {
  /**
   * Fetches all customers for a given shop.
   */
  async getCustomers(shopId: string, search?: string): Promise<Customer[]> {
    if (!isSupabaseConfigured || !shopId) return [];

    let query = supabase
      .from('customers')
      .select('*')
      .eq('shop_id', shopId)
      .order('name', { ascending: true });

    if (search && search.trim()) {
      const s = search.trim();
      query = query.or(`name.ilike.%${s}%,phone.ilike.%${s}%,email.ilike.%${s}%,gstin.ilike.%${s}%`);
    }

    const { data, error } = await query;
    if (error) {
      console.error('Error fetching customers:', error);
      throw error;
    }

    return data || [];
  },

  /**
   * Creates a new customer.
   */
  async createCustomer(
    shopId: string,
    payload: {
      name: string;
      phone?: string | null;
      email?: string | null;
      address?: string | null;
      gstin?: string | null;
      notes?: string | null;
    }
  ): Promise<Customer> {
    if (!isSupabaseConfigured || !shopId) {
      throw new Error('Supabase not configured or missing shop ID');
    }

    const { data, error } = await supabase
      .from('customers')
      .insert({
        shop_id: shopId,
        name: payload.name.trim(),
        phone: payload.phone?.trim() || null,
        email: payload.email?.trim() || null,
        address: payload.address?.trim() || null,
        gstin: payload.gstin?.trim() || null,
        notes: payload.notes?.trim() || null,
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating customer:', error);
      throw error;
    }

    return data;
  },

  /**
   * Updates an existing customer.
   */
  async updateCustomer(
    shopId: string,
    id: string,
    payload: {
      name?: string;
      phone?: string | null;
      email?: string | null;
      address?: string | null;
      gstin?: string | null;
      notes?: string | null;
    }
  ): Promise<Customer> {
    if (!isSupabaseConfigured || !shopId || !id) {
      throw new Error('Supabase not configured or missing parameters');
    }

    const updates: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };
    if (payload.name !== undefined) updates.name = payload.name.trim();
    if (payload.phone !== undefined) updates.phone = payload.phone?.trim() || null;
    if (payload.email !== undefined) updates.email = payload.email?.trim() || null;
    if (payload.address !== undefined) updates.address = payload.address?.trim() || null;
    if (payload.gstin !== undefined) updates.gstin = payload.gstin?.trim() || null;
    if (payload.notes !== undefined) updates.notes = payload.notes?.trim() || null;

    const { data, error } = await supabase
      .from('customers')
      .update(updates)
      .eq('id', id)
      .eq('shop_id', shopId)
      .select()
      .single();

    if (error) {
      console.error('Error updating customer:', error);
      throw error;
    }

    return data;
  },

  /**
   * Deletes a customer.
   */
  async deleteCustomer(shopId: string, id: string): Promise<void> {
    if (!isSupabaseConfigured || !shopId || !id) {
      throw new Error('Supabase not configured or missing parameters');
    }

    const { error } = await supabase
      .from('customers')
      .delete()
      .eq('id', id)
      .eq('shop_id', shopId);

    if (error) {
      console.error('Error deleting customer:', error);
      throw error;
    }
  },
};
