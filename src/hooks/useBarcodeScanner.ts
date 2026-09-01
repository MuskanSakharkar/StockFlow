import { useState, useEffect, useRef, useCallback } from 'react';
import { scannerService, ScannerMode, ScanResult } from '../services/scanner/scannerService';
import { scannerAudio } from '../services/scanner/scannerAudio';
import { useCartStore } from '../stores/cartStore';
import { useUIStore } from '../stores/uiStore';
import { Product } from '../types';

export interface UseBarcodeScannerOptions {
  shopId?: string;
  context?: 'billing' | 'inventory' | 'general';
  isOpen?: boolean;
  onProductFound?: (product: Product, result: ScanResult) => void;
  onProductNotFound?: (barcode: string) => void;
}

export function useBarcodeScanner(options: UseBarcodeScannerOptions = {}) {
  const { shopId, context = 'billing', isOpen = true, onProductFound, onProductNotFound } = options;
  const { addItem, items } = useCartStore();
  const { addToast } = useUIStore();

  const [mode, setModeState] = useState<ScannerMode>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('stockflow_scanner_preferred_mode');
      if (saved === 'camera' || saved === 'usb' || saved === 'bluetooth' || saved === 'manual') {
        return saved;
      }
    }
    return 'camera';
  });

  const [isSearching, setIsSearching] = useState(false);
  const [lastResult, setLastResult] = useState<ScanResult | null>(null);
  const [notFoundBarcode, setNotFoundBarcode] = useState<string | null>(null);
  const [continuousMode, setContinuousMode] = useState<boolean>(true);
  const [recentScans, setRecentScans] = useState<ScanResult[]>([]);
  const [isMuted, setIsMuted] = useState<boolean>(() => scannerAudio.isMuted());
  const [scannerListening, setScannerListening] = useState<boolean>(false);
  const [lastHardwareInput, setLastHardwareInput] = useState<string>('');

  // Refs for debounce & keyboard buffer
  const lastScannedCodeRef = useRef<string>('');
  const lastScannedTimeRef = useRef<number>(0);
  const keyBufferRef = useRef<string>('');
  const lastKeyTimeRef = useRef<number>(0);
  const keyTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const setMode = useCallback((newMode: ScannerMode) => {
    setModeState(newMode);
    if (typeof window !== 'undefined') {
      localStorage.setItem('stockflow_scanner_preferred_mode', newMode);
    }
    setLastHardwareInput('');
  }, []);

  const toggleMute = useCallback(() => {
    const next = scannerAudio.toggleMuted();
    setIsMuted(next);
  }, []);

  const toggleContinuousMode = useCallback(() => {
    setContinuousMode((prev) => !prev);
  }, []);

  const resetSession = useCallback(() => {
    setLastResult(null);
    setNotFoundBarcode(null);
    setRecentScans([]);
    setLastHardwareInput('');
    lastScannedCodeRef.current = '';
    lastScannedTimeRef.current = 0;
  }, []);

  /**
   * Main unified barcode processing pipeline.
   * Every scanner source (Camera, USB HID, Bluetooth HID, Manual) routes here.
   */
  const processBarcode = useCallback(
    async (rawCode: string, source: ScannerMode = mode): Promise<ScanResult> => {
      const sanitized = scannerService.sanitizeBarcode(rawCode);

      if (!sanitized) {
        scannerAudio.playWarning();
        const errResult: ScanResult = {
          barcode: '',
          status: 'error',
          message: 'Please enter or scan a valid barcode / SKU.',
          timestamp: Date.now(),
        };
        addToast({
          type: 'warning',
          title: 'Barcode Required',
          message: 'No barcode was detected.',
        });
        return errResult;
      }

      // Duplicate prevention for high-speed camera frame repetitions
      const now = Date.now();
      if (
        source === 'camera' &&
        lastScannedCodeRef.current === sanitized &&
        now - lastScannedTimeRef.current < 1200
      ) {
        // Ignore duplicate camera frame burst within 1.2s
        return (
          lastResult || {
            barcode: sanitized,
            status: 'found',
            timestamp: now,
          }
        );
      }

      lastScannedCodeRef.current = sanitized;
      lastScannedTimeRef.current = now;
      setIsSearching(true);
      setNotFoundBarcode(null);

      try {
        const result = await scannerService.lookupProduct({
          shopId: shopId || '',
          code: sanitized,
          sourceMode: source,
        });

        setLastResult(result);
        setRecentScans((prev) => [result, ...prev.slice(0, 19)]);

        if (result.status === 'found' && result.product) {
          const product = result.product;

          if (context === 'billing') {
            // Validate stock and add/increment in CartStore
            const cartRes = addItem(product, 1);

            if (cartRes.success) {
              scannerAudio.playSuccess();
              const latestItems = useCartStore.getState().items;
              const inCartItem = latestItems.find((i) => i.product.id === product.id);
              const currentQty = inCartItem ? inCartItem.quantity : 1;

              addToast({
                type: 'success',
                title: 'Added to Cart',
                message: `"${product.name}" added to cart (Qty: ${currentQty}).`,
              });
            } else {
              scannerAudio.playWarning();
              addToast({
                type: 'error',
                title: 'Stock Limit Reached',
                message: cartRes.message || `Cannot add more "${product.name}".`,
              });
            }
          } else {
            // Inventory or General context
            scannerAudio.playSuccess();
            addToast({
              type: 'info',
              title: 'Product Found',
              message: `Found "${product.name}" in inventory.`,
            });
          }

          if (onProductFound) {
            onProductFound(product, result);
          }
        } else if (result.status === 'out_of_stock') {
          scannerAudio.playWarning();
          addToast({
            type: 'error',
            title: 'Out of Stock',
            message: result.message || `"${result.product?.name || sanitized}" is out of stock.`,
          });
        } else if (result.status === 'not_found') {
          scannerAudio.playError();
          setNotFoundBarcode(sanitized);
          addToast({
            type: 'warning',
            title: 'Product Not Found',
            message: `No product found matching barcode "${sanitized}".`,
          });
          if (onProductNotFound) {
            onProductNotFound(sanitized);
          }
        } else {
          scannerAudio.playError();
          addToast({
            type: 'error',
            title: 'Scan Error',
            message: result.message || 'Lookup failed.',
          });
        }

        return result;
      } finally {
        setIsSearching(false);
      }
    },
    [shopId, mode, context, addItem, addToast, onProductFound, onProductNotFound, lastResult]
  );

  /**
   * Hardware Scanner (USB HID & Bluetooth HID) Keyboard Event Listener.
   * Scanners send rapid keystrokes (< 50ms interval) terminated by Enter/Tab.
   */
  useEffect(() => {
    if (!isOpen) return;

    setScannerListening(true);

    const handleKeyDown = (e: KeyboardEvent) => {
      // If user is currently typing in an input/textarea and not in USB/Bluetooth mode, do not intercept
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      // In manual mode, we let normal input typing proceed
      if (mode === 'manual' && isInput) {
        return;
      }

      const now = performance.now();
      const timeSinceLastKey = now - lastKeyTimeRef.current;
      lastKeyTimeRef.current = now;

      // Handle Enter or Suffix (End of Barcode Stream)
      if (e.key === 'Enter' || e.key === 'Tab') {
        if (keyBufferRef.current.length >= 2) {
          e.preventDefault();
          const scannedCode = keyBufferRef.current;
          keyBufferRef.current = '';
          setLastHardwareInput(scannedCode);
          processBarcode(scannedCode, mode === 'bluetooth' ? 'bluetooth' : 'usb');
        }
        return;
      }

      // Append printable single characters
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        // If elapsed time between keystrokes is too long (> 300ms) and buffer already has text, reset buffer
        if (timeSinceLastKey > 300 && keyBufferRef.current.length > 0) {
          keyBufferRef.current = '';
        }

        keyBufferRef.current += e.key;

        // Auto-detect fast scanner burst without Enter suffix
        if (keyTimeoutRef.current) {
          clearTimeout(keyTimeoutRef.current);
        }

        // If keystroke arrived within 50ms (scanner burst speed), schedule rapid flush
        keyTimeoutRef.current = setTimeout(() => {
          if (keyBufferRef.current.length >= 4) {
            const potentialBarcode = keyBufferRef.current;
            keyBufferRef.current = '';
            setLastHardwareInput(potentialBarcode);
            processBarcode(potentialBarcode, mode === 'bluetooth' ? 'bluetooth' : 'usb');
          }
        }, 120);
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);

    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      if (keyTimeoutRef.current) {
        clearTimeout(keyTimeoutRef.current);
      }
      setScannerListening(false);
    };
  }, [isOpen, mode, processBarcode]);

  return {
    mode,
    setMode,
    isSearching,
    lastResult,
    notFoundBarcode,
    setNotFoundBarcode,
    continuousMode,
    toggleContinuousMode,
    recentScans,
    isMuted,
    toggleMute,
    scannerListening,
    lastHardwareInput,
    processBarcode,
    resetSession,
  };
}
