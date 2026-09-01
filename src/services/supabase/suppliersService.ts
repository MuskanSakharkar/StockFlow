import { supabase, isSupabaseConfigured } from './client';
import { Supplier } from '../../types';

export interface SupplierWithCount extends Supplier {
  product_count?: number;
}

export const suppliersService = {
  /**
   * Fetches all suppliers for a given shop with product counts.
   */
  async getSuppliers(shopId: string, search?: string): Promise<SupplierWithCount[]> {
    if (!isSupabaseConfigured || !shopId) return [];

    let query = supabase
      .from('suppliers')
      .select('*, products:products(count)')
      .eq('shop_id', shopId)
      .order('name', { ascending: true });

    if (search && search.trim()) {
      const s = search.trim();
      query = query.or(`name.ilike.%${s}%,contact_person.ilike.%${s}%,phone.ilike.%${s}%,gstin.ilike.%${s}%`);
    }

    const { data, error } = await query;
    if (error) {
      console.error('Error fetching suppliers:', error);
      throw error;
    }

    return (data || []).map((sup: any) => ({
      ...sup,
      product_count: sup.products?.[0]?.count || 0,
    }));
  },

  /**
   * Creates a new supplier.
   */
  async createSupplier(
    shopId: string,
    payload: {
      name: string;
      contact_person?: string | null;
      phone?: string | null;
      email?: string | null;
      gstin?: string | null;
      address?: string | null;
      notes?: string | null;
    }
  ): Promise<Supplier> {
    if (!isSupabaseConfigured || !shopId) {
      throw new Error('Supabase not configured or missing shop ID');
    }

    const { data, error } = await supabase
      .from('suppliers')
      .insert({
        shop_id: shopId,
        name: payload.name.trim(),
        contact_person: payload.contact_person?.trim() || null,
        phone: payload.phone?.trim() || null,
        email: payload.email?.trim() || null,
        gstin: payload.gstin?.trim() || null,
        address: payload.address?.trim() || null,
        notes: payload.notes?.trim() || null,
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating supplier:', error);
      throw error;
    }

    return data;
  },

  /**
   * Updates an existing supplier.
   */
  async updateSupplier(
    shopId: string,
    id: string,
    payload: {
      name?: string;
      contact_person?: string | null;
      phone?: string | null;
      email?: string | null;
      gstin?: string | null;
      address?: string | null;
      notes?: string | null;
    }
  ): Promise<Supplier> {
    if (!isSupabaseConfigured || !shopId || !id) {
      throw new Error('Supabase not configured or missing parameters');
    }

    const updates: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };
    if (payload.name !== undefined) updates.name = payload.name.trim();
    if (payload.contact_person !== undefined) updates.contact_person = payload.contact_person?.trim() || null;
    if (payload.phone !== undefined) updates.phone = payload.phone?.trim() || null;
    if (payload.email !== undefined) updates.email = payload.email?.trim() || null;
    if (payload.gstin !== undefined) updates.gstin = payload.gstin?.trim() || null;
    if (payload.address !== undefined) updates.address = payload.address?.trim() || null;
    if (payload.notes !== undefined) updates.notes = payload.notes?.trim() || null;

    const { data, error } = await supabase
      .from('suppliers')
      .update(updates)
      .eq('id', id)
      .eq('shop_id', shopId)
      .select()
      .single();

    if (error) {
      console.error('Error updating supplier:', error);
      throw error;
    }

    return data;
  },

  /**
   * Deletes a supplier.
   */
  async deleteSupplier(shopId: string, id: string): Promise<void> {
    if (!isSupabaseConfigured || !shopId || !id) {
      throw new Error('Supabase not configured or missing parameters');
    }

    const { error } = await supabase
      .from('suppliers')
      .delete()
      .eq('id', id)
      .eq('shop_id', shopId);

    if (error) {
      console.error('Error deleting supplier:', error);
      throw error;
    }
  },
};
