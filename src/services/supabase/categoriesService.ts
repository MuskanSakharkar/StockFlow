import { supabase, isSupabaseConfigured } from './client';
import { Category } from '../../types';

export interface CategoryWithCount extends Category {
  product_count?: number;
}

export const categoriesService = {
  /**
   * Fetches all categories for a given shop with product counts.
   */
  async getCategories(shopId: string, search?: string): Promise<CategoryWithCount[]> {
    if (!isSupabaseConfigured || !shopId) return [];

    let query = supabase
      .from('categories')
      .select('*, products:products(count)')
      .eq('shop_id', shopId)
      .order('name', { ascending: true });

    if (search && search.trim()) {
      query = query.ilike('name', `%${search.trim()}%`);
    }

    const { data, error } = await query;
    if (error) {
      console.error('Error fetching categories:', error);
      throw error;
    }

    return (data || []).map((cat: any) => ({
      ...cat,
      product_count: cat.products?.[0]?.count || 0,
    }));
  },

  /**
   * Creates a new category.
   */
  async createCategory(
    shopId: string,
    payload: { name: string; description?: string | null; color?: string; icon?: string | null }
  ): Promise<Category> {
    if (!isSupabaseConfigured || !shopId) {
      throw new Error('Supabase not configured or missing shop ID');
    }

    const { data, error } = await supabase
      .from('categories')
      .insert({
        shop_id: shopId,
        name: payload.name.trim(),
        description: payload.description?.trim() || null,
        color: payload.color || '#2563EB',
        icon: payload.icon || null,
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating category:', error);
      throw error;
    }

    return data;
  },

  /**
   * Updates an existing category.
   */
  async updateCategory(
    shopId: string,
    id: string,
    payload: { name?: string; description?: string | null; color?: string; icon?: string | null }
  ): Promise<Category> {
    if (!isSupabaseConfigured || !shopId || !id) {
      throw new Error('Supabase not configured or missing parameters');
    }

    const updates: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };
    if (payload.name !== undefined) updates.name = payload.name.trim();
    if (payload.description !== undefined) updates.description = payload.description?.trim() || null;
    if (payload.color !== undefined) updates.color = payload.color;
    if (payload.icon !== undefined) updates.icon = payload.icon;

    const { data, error } = await supabase
      .from('categories')
      .update(updates)
      .eq('id', id)
      .eq('shop_id', shopId)
      .select()
      .single();

    if (error) {
      console.error('Error updating category:', error);
      throw error;
    }

    return data;
  },

  /**
   * Deletes a category.
   */
  async deleteCategory(shopId: string, id: string): Promise<void> {
    if (!isSupabaseConfigured || !shopId || !id) {
      throw new Error('Supabase not configured or missing parameters');
    }

    const { error } = await supabase
      .from('categories')
      .delete()
      .eq('id', id)
      .eq('shop_id', shopId);

    if (error) {
      console.error('Error deleting category:', error);
      throw error;
    }
  },
};
