import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Camera, CameraOff, RefreshCw, SwitchCamera, Zap, ZapOff } from 'lucide-react';
import { Button } from '../ui/Button';
import { normalizeBarcode } from '../../lib/utils';

interface CameraScannerViewProps {
  onScan: (barcode: string) => void;
  isPaused?: boolean;
}

declare global {
  interface Window {
    Html5Qrcode?: any;
    Html5QrcodeSupportedFormats?: any;
  }
}

export const CameraScannerView: React.FC<CameraScannerViewProps> = ({ onScan, isPaused = false }) => {
  const [cameras, setCameras] = useState<Array<{ id: string; label: string }>>([]);
  const [activeCameraId, setActiveCameraId] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(true);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isPermissionDenied, setIsPermissionDenied] = useState<boolean>(false);
  const [torchSupported, setTorchSupported] = useState<boolean>(false);
  const [isTorchOn, setIsTorchOn] = useState<boolean>(false);

  const scannerRef = useRef<any>(null);
  const containerId = useRef(`stockflow-qr-reader-${Math.random().toString(36).substring(2, 9)}`).current;
  const isRunningRef = useRef<boolean>(false);
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  // Helper to ensure html5-qrcode is loaded in DOM
  const loadScript = (): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (window.Html5Qrcode) {
        resolve();
        return;
      }
      const existingScript = document.getElementById('html5-qrcode-cdn-script');
      if (existingScript) {
        existingScript.addEventListener('load', () => resolve());
        existingScript.addEventListener('error', () => reject(new Error('Failed to load barcode engine.')));
        return;
      }
      const script = document.createElement('script');
      script.id = 'html5-qrcode-cdn-script';
      script.src = 'https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js';
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Failed to load barcode camera scanner library.'));
      document.head.appendChild(script);
    });
  };

  // Initialize camera list & permissions
  const initCameras = useCallback(async () => {
    setIsInitializing(true);
    setCameraError(null);
    setIsPermissionDenied(false);

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera access is not supported by your current browser environment.');
      }

      await loadScript();

      if (!window.Html5Qrcode) {
        throw new Error('Html5Qrcode scanner engine could not be initialized.');
      }

      const devices = await window.Html5Qrcode.getCameras();

      if (!devices || devices.length === 0) {
        setCameraError('No camera detected on this device. Connect a webcam or switch to USB/Manual scanner.');
        return;
      }

      setCameras(devices);

      // Prefer rear/environment facing camera
      const backCam = devices.find((d: any) =>
        d.label.toLowerCase().includes('back') ||
        d.label.toLowerCase().includes('environment') ||
        d.label.toLowerCase().includes('rear')
      );

      const chosenCam = backCam || devices[0];
      setActiveCameraId(chosenCam.id);
    } catch (err: any) {
      console.error('Camera initialization error:', err);
      const errMsg = String(err?.message || err);

      if (
        errMsg.toLowerCase().includes('permission') ||
        errMsg.toLowerCase().includes('notallowederror') ||
        errMsg.toLowerCase().includes('denied')
      ) {
        setIsPermissionDenied(true);
        setCameraError('Camera permission is required to scan barcodes. Please allow camera access in your browser settings.');
      } else {
        setCameraError(errMsg || 'Failed to initialize camera.');
      }
    } finally {
      setIsInitializing(false);
    }
  }, []);

  useEffect(() => {
    initCameras();
  }, [initCameras]);

  // Start / Stop Scanner Stream on Camera ID change
  useEffect(() => {
    if (!activeCameraId || isInitializing || isPermissionDenied || !window.Html5Qrcode) return;

    let mounted = true;
    
    // Explicitly configure supported formats to boost decoding performance
    const supportedFormats = window.Html5QrcodeSupportedFormats ? [
      window.Html5QrcodeSupportedFormats.EAN_13,
      window.Html5QrcodeSupportedFormats.EAN_8,
      window.Html5QrcodeSupportedFormats.UPC_A,
      window.Html5QrcodeSupportedFormats.UPC_E,
      window.Html5QrcodeSupportedFormats.CODE_128,
      window.Html5QrcodeSupportedFormats.CODE_39,
      window.Html5QrcodeSupportedFormats.ITF,
      window.Html5QrcodeSupportedFormats.QR_CODE,
    ].filter(Boolean) : undefined;

    const scanner = new window.Html5Qrcode(containerId, {
      formatsToSupport: supportedFormats,
      verbose: false,
    });
    scannerRef.current = scanner;

    const config = {
      fps: 25, // Snappy frame rate for rapid barcode detection
      qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
        // Broad rectangular area for both wide 1D barcodes and 2D QR codes
        const width = Math.min(Math.floor(viewfinderWidth * 0.88), 380);
        const height = Math.min(Math.floor(viewfinderHeight * 0.65), 220);
        return { width, height };
      },
      aspectRatio: 1.333333,
      disableFlip: false,
      videoConstraints: {
        facingMode: 'environment',
        width: { ideal: 1280, min: 640 },
        height: { ideal: 720, min: 480 },
      },
    };

    let lastDetectedCode = '';
    let lastDetectedTime = 0;

    scanner
      .start(
        activeCameraId,
        config,
        (decodedText: string) => {
          if (!mounted || !decodedText) return;
          const normalized = normalizeBarcode(decodedText);
          if (!normalized) return;

          const now = Date.now();
          // Throttle duplicate scans of the exact same code within 1.2s
          if (normalized === lastDetectedCode && now - lastDetectedTime < 1200) {
            return;
          }

          lastDetectedCode = normalized;
          lastDetectedTime = now;
          onScanRef.current(normalized);
        },
        () => {
          // Ignore transient frame scan misses
        }
      )
      .then(() => {
        if (!mounted) return;
        isRunningRef.current = true;
        try {
          const track = scanner.getRunningTrackCameraCapabilities();
          if (track && track.torchFeature && track.torchFeature().isSupported()) {
            setTorchSupported(true);
          }
        } catch {
          setTorchSupported(false);
        }
      })
      .catch((err: any) => {
        if (!mounted) return;
        console.error('Failed to start camera scanner:', err);
        setCameraError('Failed to start camera stream. Try refreshing or choosing another camera.');
      });

    return () => {
      mounted = false;
      if (scannerRef.current && isRunningRef.current) {
        scannerRef.current
          .stop()
          .catch(() => {})
          .finally(() => {
            isRunningRef.current = false;
            try {
              scannerRef.current?.clear();
            } catch {}
          });
      }
    };
  }, [activeCameraId, containerId, isInitializing, isPermissionDenied]);

  // Handle Pause / Resume
  useEffect(() => {
    if (!scannerRef.current || !isRunningRef.current) return;
    try {
      if (isPaused) {
        scannerRef.current.pause(true);
      } else {
        scannerRef.current.resume();
      }
    } catch {
      // Ignore pause transition errors
    }
  }, [isPaused]);

  const handleSwitchCamera = () => {
    if (cameras.length <= 1) return;
    const currentIndex = cameras.findIndex((c) => c.id === activeCameraId);
    const nextIndex = (currentIndex + 1) % cameras.length;
    setActiveCameraId(cameras[nextIndex].id);
  };

  const handleToggleTorch = async () => {
    if (!scannerRef.current || !torchSupported) return;
    try {
      const nextState = !isTorchOn;
      await scannerRef.current.applyVideoConstraints({
        advanced: [{ torch: nextState }],
      });
      setIsTorchOn(nextState);
    } catch (e) {
      console.warn('Torch toggle not supported on this track', e);
    }
  };

  return (
    <div className="space-y-3">
      {/* Viewport Frame */}
      <div className="relative w-full aspect-4/3 max-h-[340px] bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 shadow-inner flex items-center justify-center">
        {/* Real HTML5 QR & Barcode Canvas Host */}
        <div id={containerId} className="w-full h-full object-cover" />

        {/* Reticle Target Overlay (Laser Line + Corner Markers) */}
        {!cameraError && !isInitializing && (
          <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center p-6 z-10">
            {/* Targeted Scanning Box */}
            <div className="relative w-64 sm:w-72 h-36 sm:h-44 border-2 border-dashed border-blue-400/70 rounded-xl flex items-center justify-center shadow-[0_0_0_9999px_rgba(15,23,42,0.45)]">
              <div className="absolute -top-1 -left-1 w-4 h-4 border-t-3 border-l-3 border-blue-500 rounded-tl" />
              <div className="absolute -top-1 -right-1 w-4 h-4 border-t-3 border-r-3 border-blue-500 rounded-tr" />
              <div className="absolute -bottom-1 -left-1 w-4 h-4 border-b-3 border-l-3 border-blue-500 rounded-bl" />
              <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-3 border-r-3 border-blue-500 rounded-br" />

              {/* Scanning Laser Line */}
              <div className="absolute inset-x-2 h-0.5 bg-gradient-to-r from-transparent via-blue-400 to-transparent shadow-[0_0_8px_rgba(59,130,246,0.9)] animate-bounce" />

              <span className="text-[11px] font-medium text-white/90 bg-slate-900/80 px-2.5 py-1 rounded-md backdrop-blur-xs tracking-wide">
                Align barcode inside frame
              </span>
            </div>
          </div>
        )}

        {/* Loading Spinner State */}
        {isInitializing && (
          <div className="absolute inset-0 bg-slate-950/90 z-20 flex flex-col items-center justify-center gap-3 text-slate-300">
            <RefreshCw className="w-7 h-7 animate-spin text-blue-500" />
            <span className="text-xs font-semibold">Initializing camera scanner...</span>
          </div>
        )}

        {/* Error / Permission Denied State */}
        {cameraError && !isInitializing && (
          <div className="absolute inset-0 bg-slate-950/95 z-20 p-6 flex flex-col items-center justify-center text-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center">
              <CameraOff className="w-6 h-6" />
            </div>
            <div className="space-y-1 max-w-sm">
              <h4 className="text-sm font-bold text-white">
                {isPermissionDenied ? 'Camera Permission Required' : 'Camera Unavailable'}
              </h4>
              <p className="text-xs text-slate-400">{cameraError}</p>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <Button size="sm" variant="primary" onClick={initCameras} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>
                Retry Camera
              </Button>
            </div>
          </div>
        )}

        {/* Live Video Indicator Badge */}
        {!cameraError && !isInitializing && (
          <div className="absolute top-3 left-3 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900/80 backdrop-blur-xs text-[11px] font-medium text-white border border-slate-700/60">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Camera Active</span>
          </div>
        )}

        {/* Floating Camera Controls (Switch Camera, Torch) */}
        {!cameraError && !isInitializing && (
          <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
            {torchSupported && (
              <button
                type="button"
                onClick={handleToggleTorch}
                className={`p-2 rounded-xl text-white backdrop-blur-xs border transition-all ${
                  isTorchOn
                    ? 'bg-amber-500/80 border-amber-400 text-slate-950'
                    : 'bg-slate-900/80 border-slate-700 hover:bg-slate-800'
                }`}
                title={isTorchOn ? 'Turn Flash Off' : 'Turn Flash On'}
              >
                {isTorchOn ? <Zap className="w-4 h-4" /> : <ZapOff className="w-4 h-4" />}
              </button>
            )}

            {cameras.length > 1 && (
              <button
                type="button"
                onClick={handleSwitchCamera}
                className="p-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-white backdrop-blur-xs border border-slate-700 transition-all flex items-center gap-1 text-xs"
                title="Switch Camera (Front/Back)"
              >
                <SwitchCamera className="w-4 h-4" />
                <span className="text-[10px] hidden sm:inline">Switch</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Helper Barcode Format Tags */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-500 dark:text-slate-400">
        <span>Supports: EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, ITF &amp; QR</span>
        {cameras.length > 0 && activeCameraId && (
          <span className="font-mono text-[10px] text-slate-400">
            {cameras.find((c) => c.id === activeCameraId)?.label.slice(0, 24) || 'Default Camera'}
          </span>
        )}
      </div>
    </div>
  );
};
