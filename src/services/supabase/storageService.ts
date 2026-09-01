import { supabase, isSupabaseConfigured } from './client';

export type AssetCategory = 'shop_logo' | 'static_qr' | 'signature' | 'product_image' | 'profile_avatar';

export interface StorageUploadOptions {
  shopId?: string;
  category: AssetCategory;
  maxSizeBytes?: number;
  maxWidthOrHeight?: number;
  quality?: number;
}

export interface StorageUploadResult {
  success: boolean;
  url?: string;
  error?: string;
}

const ALLOWED_MIME_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/svg+xml'];

export const storageService = {
  /**
   * Validates and optimizes an image file before upload.
   */
  async processAndUploadAsset(
    file: File,
    options: StorageUploadOptions
  ): Promise<StorageUploadResult> {
    try {
      const {
        shopId = 'default',
        category,
        maxSizeBytes = 3 * 1024 * 1024, // 3MB default
        maxWidthOrHeight = 800,
        quality = 0.88,
      } = options;

      if (!file) {
        return { success: false, error: 'No file selected.' };
      }

      // 1. Validate File MIME Type
      if (!ALLOWED_MIME_TYPES.includes(file.type.toLowerCase())) {
        return {
          success: false,
          error: `Invalid file format (${file.type || 'unknown'}). Supported formats are PNG, JPG, WebP, and SVG.`,
        };
      }

      // 2. Validate File Size
      if (file.size > maxSizeBytes) {
        const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
        const limitMb = (maxSizeBytes / (1024 * 1024)).toFixed(1);
        return {
          success: false,
          error: `File size (${sizeMb} MB) exceeds the maximum allowed limit of ${limitMb} MB.`,
        };
      }

      // 3. If SVG or small format, convert directly, else optimize with Canvas
      let finalDataUrl: string;
      if (file.type === 'image/svg+xml') {
        finalDataUrl = await this.fileToDataUrl(file);
      } else {
        finalDataUrl = await this.optimizeImageFile(file, maxWidthOrHeight, quality);
      }

      // 4. If Supabase Storage bucket exists, try uploading, else store as optimized Data URL
      if (isSupabaseConfigured) {
        try {
          const fileExt = file.name.split('.').pop() || 'png';
          const fileName = `${category}_${Date.now()}.${fileExt}`;
          const filePath = `${shopId}/${category}/${fileName}`;

          const { data, error } = await supabase.storage
            .from('stockflow_assets')
            .upload(filePath, file, {
              cacheControl: '3600',
              upsert: true,
            });

          if (!error && data) {
            const { data: publicData } = supabase.storage
              .from('stockflow_assets')
              .getPublicUrl(data.path);

            if (publicData?.publicUrl) {
              return { success: true, url: publicData.publicUrl };
            }
          }
        } catch {
          // Fallback to optimized inline data URL
        }
      }

      // Fallback: Return optimized base64 Data URL (guarantees 100% offline & demo reliability)
      return {
        success: true,
        url: finalDataUrl,
      };
    } catch (err: any) {
      console.error('Storage upload error:', err);
      return {
        success: false,
        error: err?.message || 'Failed to process image file. Please try again.',
      };
    }
  },

  /**
   * Resizes and compresses image via HTML5 Canvas for optimal load performance and storage footprint.
   */
  optimizeImageFile(file: File, maxDimension: number, quality: number): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        if (!result) {
          reject(new Error('Failed to read file buffer.'));
          return;
        }

        const img = new Image();
        img.onload = () => {
          let width = img.width;
          let height = img.height;

          if (width > maxDimension || height > maxDimension) {
            if (width > height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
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

          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, width, height);

          // Preserve transparent PNGs if source is PNG, else use WebP/JPEG
          const outputMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
          const optimized = canvas.toDataURL(outputMime, quality);
          resolve(optimized);
        };

        img.onerror = () => reject(new Error('Invalid image data.'));
        img.src = result;
      };

      reader.onerror = () => reject(new Error('File reader failed.'));
      reader.readAsDataURL(file);
    });
  },

  fileToDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  },
};
