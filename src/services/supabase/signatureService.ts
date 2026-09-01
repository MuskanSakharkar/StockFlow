import { supabase, isSupabaseConfigured } from './client';

const MAX_SIGNATURE_SIZE_BYTES = 2 * 1024 * 1024; // 2MB
const ALLOWED_MIME_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];

export interface SignatureUploadResult {
  success: boolean;
  signatureUrl?: string;
  error?: string;
}

export const signatureService = {
  /**
   * Validates and processes a file selected from the native file picker.
   */
  async processAndUploadSignature(
    shopId: string,
    file: File
  ): Promise<SignatureUploadResult> {
    try {
      if (!shopId) {
        return { success: false, error: 'Active shop ID is missing.' };
      }

      if (!file) {
        return { success: false, error: 'No file selected.' };
      }

      // 1. Validate File MIME Type
      if (!ALLOWED_MIME_TYPES.includes(file.type.toLowerCase())) {
        return {
          success: false,
          error: `Invalid file format (${file.type || 'unknown'}). Please upload a PNG, JPG, or WebP signature image.`,
        };
      }

      // 2. Validate File Size
      if (file.size > MAX_SIGNATURE_SIZE_BYTES) {
        const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
        return {
          success: false,
          error: `File size (${sizeMb} MB) exceeds the 2 MB limit. Please choose a smaller image.`,
        };
      }

      // 3. Read image as Data URL and resize/compress if needed for clean embedding
      const dataUrl = await this.fileToOptimizedDataUrl(file);

      // 4. Try updating Supabase database
      let dbUpdated = false;
      if (isSupabaseConfigured) {
        try {
          const { error } = await supabase
            .from('shops')
            .update({
              signature_url: dataUrl,
              updated_at: new Date().toISOString(),
            })
            .eq('id', shopId);

          if (!error) {
            dbUpdated = true;
          } else {
            console.warn('Supabase shops table update error for signature_url (falling back to cache):', error);
          }
        } catch (dbErr) {
          console.warn('Could not save signature directly to Supabase shops table:', dbErr);
        }
      }

      // 5. Always persist to localStorage cache for the shop for seamless resilience
      try {
        localStorage.setItem(`stockflow_shop_signature_${shopId}`, dataUrl);
      } catch (cacheErr) {
        console.warn('Could not cache signature in localStorage:', cacheErr);
      }

      return {
        success: true,
        signatureUrl: dataUrl,
      };
    } catch (err: any) {
      console.error('Error processing signature upload:', err);
      return {
        success: false,
        error: err?.message || 'Failed to upload authorized signature. Please try again.',
      };
    }
  },

  /**
   * Retrieves the active signature for a shop.
   */
  getShopSignature(shopId: string, shopSignatureUrl?: string | null): string | null {
    if (shopSignatureUrl && shopSignatureUrl.trim().length > 0) {
      return shopSignatureUrl;
    }
    if (!shopId) return null;
    try {
      return localStorage.getItem(`stockflow_shop_signature_${shopId}`);
    } catch {
      return null;
    }
  },

  /**
   * Removes the authorized signature for a shop.
   */
  async removeShopSignature(shopId: string): Promise<boolean> {
    if (!shopId) return false;

    try {
      if (isSupabaseConfigured) {
        await supabase
          .from('shops')
          .update({
            signature_url: null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', shopId);
      }

      localStorage.removeItem(`stockflow_shop_signature_${shopId}`);
      return true;
    } catch (err) {
      console.error('Error removing signature:', err);
      localStorage.removeItem(`stockflow_shop_signature_${shopId}`);
      return false;
    }
  },

  /**
   * Helper to convert File to optimized Base64 Data URL with canvas smoothing.
   */
  fileToOptimizedDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        if (!result) {
          reject(new Error('Failed to read image file.'));
          return;
        }

        const img = new Image();
        img.onload = () => {
          // Constrain dimensions to max 600px width/height for fast PDF embedding and minimal storage
          const maxDim = 600;
          let width = img.width;
          let height = img.height;

          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(result);
            return;
          }

          ctx.drawImage(img, 0, 0, width, height);
          const compressedDataUrl = canvas.toDataURL('image/png');
          resolve(compressedDataUrl);
        };
        img.onerror = () => resolve(result);
        img.src = result;
      };
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(file);
    });
  },
};
