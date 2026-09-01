import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { platformService } from './platformService';

export interface SaveFileOptions {
  fileName: string;
  blob?: Blob;
  base64Data?: string;
  mimeType?: string;
  directory?: Directory;
}

export interface SaveFileResult {
  success: boolean;
  uri?: string;
  filePath?: string;
  message?: string;
}

export const filesystemService = {
  /**
   * Helper to convert Blob to Base64 string.
   */
  async blobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const res = reader.result as string;
        const base64 = res.includes(',') ? res.split(',')[1] : res;
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  },

  /**
   * Saves a file to the device filesystem on Android/iOS, or triggers a browser download on Web.
   */
  async saveFile(options: SaveFileOptions): Promise<SaveFileResult> {
    const {
      fileName,
      blob,
      base64Data,
      mimeType = 'application/pdf',
      directory = Directory.Documents,
    } = options;

    const cleanFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');

    try {
      // --- NATIVE CAPACITOR (Android / iOS) ---
      if (platformService.isNative()) {
        let base64 = base64Data;
        if (!base64 && blob) {
          base64 = await this.blobToBase64(blob);
        }

        if (!base64) {
          throw new Error('No data provided to save file.');
        }

        // Write file to native Documents or Cache directory
        const result = await Filesystem.writeFile({
          path: cleanFileName,
          data: base64,
          directory,
          recursive: true,
        });

        return {
          success: true,
          uri: result.uri,
          filePath: cleanFileName,
          message: `Saved ${cleanFileName} successfully.`,
        };
      }

      // --- WEB BROWSER ---
      if (!blob && base64Data) {
        // Convert base64 back to blob for web download
        const byteCharacters = atob(base64Data);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const generatedBlob = new Blob([byteArray], { type: mimeType });
        this.triggerBrowserDownload(generatedBlob, cleanFileName);
      } else if (blob) {
        this.triggerBrowserDownload(blob, cleanFileName);
      }

      return {
        success: true,
        message: `Downloaded ${cleanFileName}`,
      };
    } catch (err: any) {
      console.error('Error saving file in filesystemService:', err);
      // Fallback: If native write fails (e.g. permission issue in some Android scopes), try Cache directory or browser blob trigger
      if (platformService.isNative() && directory !== Directory.Cache) {
        try {
          return await this.saveFile({ ...options, directory: Directory.Cache });
        } catch (innerErr: any) {
          return { success: false, message: innerErr.message || 'Failed to save file.' };
        }
      }
      return { success: false, message: err.message || 'Failed to save file.' };
    }
  },

  /**
   * Helper to trigger standard web browser file download.
   */
  triggerBrowserDownload(blob: Blob, fileName: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      try {
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      } catch {}
    }, 1000);
  },
};
