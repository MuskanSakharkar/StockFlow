import { Share } from '@capacitor/share';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { platformService } from './platformService';

export interface ShareFileOptions {
  blob?: Blob;
  base64Data?: string;
  fileName: string;
  mimeType?: string;
  title?: string;
  text?: string;
  dialogTitle?: string;
}

export interface ShareResult {
  success: boolean;
  message?: string;
  cancelled?: boolean;
}

export const shareService = {
  /**
   * Checks if native or Web Share is available.
   */
  async canShare(): Promise<boolean> {
    if (platformService.isNative()) {
      try {
        const res = await Share.canShare();
        return res.value;
      } catch {
        return true;
      }
    }
    return typeof navigator !== 'undefined' && !!navigator.share;
  },

  /**
   * Helper to convert Blob to Base64 string.
   */
  async blobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const res = reader.result as string;
        // Strip data:application/pdf;base64, prefix
        const base64 = res.includes(',') ? res.split(',')[1] : res;
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  },

  /**
   * Shares a file (such as an A4 invoice PDF or CSV export) using native Android share sheet or Web Share API.
   */
  async shareFile(options: ShareFileOptions): Promise<ShareResult> {
    const {
      blob,
      base64Data,
      fileName,
      mimeType = 'application/pdf',
      title = 'StockFlow Document',
      text = '',
      dialogTitle = 'Share Document via',
    } = options;

    try {
      // --- NATIVE CAPACITOR (Android / iOS) ---
      if (platformService.isNative()) {
        let base64 = base64Data;
        if (!base64 && blob) {
          base64 = await this.blobToBase64(blob);
        }

        if (!base64) {
          throw new Error('No data provided for file sharing.');
        }

        // Clean file name
        const cleanFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');

        // Write temporarily to Cache directory
        const savedFile = await Filesystem.writeFile({
          path: `share_cache/${cleanFileName}`,
          data: base64,
          directory: Directory.Cache,
          recursive: true,
        });

        // Trigger native Android Share Sheet
        await Share.share({
          title,
          text,
          files: [savedFile.uri],
          dialogTitle,
        });

        return { success: true, message: 'Document shared successfully.' };
      }

      // --- WEB BROWSER PLATFORM ---
      if (typeof navigator !== 'undefined' && navigator.share) {
        let fileObj: File | null = null;
        if (blob) {
          fileObj = new File([blob], fileName, { type: mimeType });
        }

        if (fileObj && navigator.canShare && navigator.canShare({ files: [fileObj] })) {
          await navigator.share({
            title,
            text,
            files: [fileObj],
          });
          return { success: true, message: 'Document shared successfully.' };
        }

        // Fallback: share text & URL if file sharing unsupported in browser
        await navigator.share({
          title,
          text,
        });
        return { success: true, message: 'Details shared successfully.' };
      }

      return {
        success: false,
        message: 'Share is not supported on this browser. File has been saved locally.',
      };
    } catch (err: any) {
      if (err.name === 'AbortError' || (err.message && err.message.toLowerCase().includes('canceled'))) {
        return { success: true, cancelled: true, message: 'Share action cancelled.' };
      }
      console.error('Error in shareFile:', err);
      return { success: false, message: err.message || 'Failed to share file.' };
    }
  },

  /**
   * Shares plain text / payment links / summaries.
   */
  async shareText(title: string, text: string, url?: string, dialogTitle?: string): Promise<ShareResult> {
    try {
      if (platformService.isNative()) {
        await Share.share({
          title,
          text,
          url,
          dialogTitle: dialogTitle || 'Share via',
        });
        return { success: true };
      }

      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title,
          text,
          url,
        });
        return { success: true };
      }

      // Fallback: copy to clipboard
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(`${text}${url ? `\n${url}` : ''}`);
        return { success: true, message: 'Copied to clipboard.' };
      }

      return { success: false, message: 'Sharing not supported on this device.' };
    } catch (err: any) {
      if (err.name === 'AbortError' || (err.message && err.message.toLowerCase().includes('canceled'))) {
        return { success: true, cancelled: true };
      }
      return { success: false, message: err.message || 'Failed to share.' };
    }
  },
};
