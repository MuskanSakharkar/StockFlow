import { Camera, CameraResultType, CameraSource, PermissionStatus, CameraPermissionState } from '@capacitor/camera';
import { platformService } from './platformService';

export interface CameraPhotoResult {
  success: boolean;
  base64String?: string;
  dataUrl?: string;
  blob?: Blob;
  format?: string;
  errorMessage?: string;
  cancelled?: boolean;
}

export const cameraService = {
  /**
   * Checks if camera permission is granted.
   */
  async checkPermissions(): Promise<{ camera: CameraPermissionState }> {
    if (platformService.isNative()) {
      try {
        const status: PermissionStatus = await Camera.checkPermissions();
        return { camera: status.camera };
      } catch (err) {
        console.warn('Error checking native camera permissions:', err);
        return { camera: 'prompt' };
      }
    }

    // Web permission check
    if (typeof navigator !== 'undefined' && navigator.permissions && navigator.permissions.query) {
      try {
        const result = await navigator.permissions.query({ name: 'camera' as any });
        const state = result.state;
        if (state === 'granted' || state === 'denied' || state === 'prompt') {
          return { camera: state };
        }
        return { camera: 'prompt' };
      } catch {
        return { camera: 'prompt' };
      }
    }

    return { camera: 'prompt' };
  },

  /**
   * Explicitly requests camera permission from the user.
   */
  async requestPermissions(): Promise<boolean> {
    if (platformService.isNative()) {
      try {
        const status = await Camera.requestPermissions({ permissions: ['camera'] });
        return status.camera === 'granted';
      } catch (err) {
        console.warn('Error requesting native camera permissions:', err);
        return false;
      }
    }

    // Web: requesting userMedia triggers permission prompt
    if (typeof navigator !== 'undefined' && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        stream.getTracks().forEach((track) => track.stop());
        return true;
      } catch (err) {
        console.warn('Web camera permission denied:', err);
        return false;
      }
    }

    return false;
  },

  /**
   * Captures an image using the native camera or photo library on Android/iOS/Web.
   */
  async takePhoto(source: CameraSource = CameraSource.Prompt): Promise<CameraPhotoResult> {
    try {
      if (platformService.isNative()) {
        const image = await Camera.getPhoto({
          quality: 90,
          allowEditing: false,
          resultType: CameraResultType.Base64,
          source,
        });

        if (!image.base64String) {
          return { success: false, errorMessage: 'No image data captured.' };
        }

        const mimeType = image.format ? `image/${image.format}` : 'image/jpeg';
        const dataUrl = `data:${mimeType};base64,${image.base64String}`;

        // Convert base64 to Blob for easy Supabase storage upload
        const byteCharacters = atob(image.base64String);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: mimeType });

        return {
          success: true,
          base64String: image.base64String,
          dataUrl,
          blob,
          format: image.format,
        };
      }

      return {
        success: false,
        errorMessage: 'Native camera capture is running on web. Please use standard file input.',
      };
    } catch (err: any) {
      if (err.message && (err.message.includes('User cancelled') || err.message.includes('cancelled'))) {
        return { success: false, cancelled: true };
      }
      return { success: false, errorMessage: err.message || 'Failed to capture photo.' };
    }
  },
};
