import React, { useRef, useEffect } from 'react';
import { Usb, Bluetooth, Radio, CheckCircle2, ShieldCheck, Sparkles, HelpCircle, Keyboard } from 'lucide-react';
import { ScannerMode } from '../../services/scanner/scannerService';

interface HardwareScannerViewProps {
  mode: 'usb' | 'bluetooth';
  isListening: boolean;
  lastScannedInput?: string;
  onManualSubmit?: (code: string) => void;
}

export const HardwareScannerView: React.FC<HardwareScannerViewProps> = ({
  mode,
  isListening,
  lastScannedInput,
  onManualSubmit,
}) => {
  const inputBufferRef = useRef<HTMLInputElement>(null);

  // Keep focus on hidden/auxiliary capture target
  useEffect(() => {
    const focusTimer = setTimeout(() => {
      inputBufferRef.current?.focus();
    }, 100);
    return () => clearTimeout(focusTimer);
  }, [mode]);

  const isUsb = mode === 'usb';

  return (
    <div className="space-y-4">
      {/* Ready / Listening Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-slate-900 to-slate-950 p-6 text-white border border-slate-800 shadow-xl">
        {/* Ambient Radar Ring Effect */}
        <div className="absolute -right-8 -top-8 w-44 h-44 rounded-full bg-blue-600/10 pointer-events-none blur-xl" />

        <div className="relative z-10 flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left">
          {/* Animated Icon Avatar */}
          <div className="relative shrink-0">
            <div className="w-14 h-14 rounded-2xl bg-blue-600/20 text-blue-400 border border-blue-500/30 flex items-center justify-center shadow-lg">
              {isUsb ? <Usb className="w-7 h-7 animate-pulse" /> : <Bluetooth className="w-7 h-7 animate-pulse" />}
            </div>
            {/* Listening Indicator Dot */}
            <span className="absolute -bottom-1 -right-1 flex h-4 w-4">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500 border-2 border-slate-900" />
            </span>
          </div>

          <div className="space-y-1.5 flex-1">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h3 className="text-base font-bold text-white tracking-tight">
                {isUsb ? 'USB Barcode Scanner Ready' : 'Bluetooth HID Scanner Ready'}
              </h3>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <Radio className="w-2.5 h-2.5 animate-pulse" />
                Listening Active
              </span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {isUsb
                ? 'Connect your standard USB barcode scanner to this computer or POS terminal, then scan any item barcode.'
                : 'Pair your wireless barcode scanner with your device using OS Bluetooth Settings. Once paired, scan any product.'}
            </p>
          </div>
        </div>

        {/* Real-time Keystroke Signal Banner */}
        <div className="mt-5 pt-4 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-slate-400">
            <Keyboard className="w-4 h-4 text-blue-400" />
            <span>Mode: Standard HID Keyboard Emulation (Plug &amp; Play)</span>
          </div>

          {lastScannedInput ? (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-950/60 border border-blue-800 text-blue-300 font-mono text-[11px]">
              <span>Last received:</span>
              <strong className="text-white">{lastScannedInput}</strong>
            </div>
          ) : (
            <div className="text-[11px] text-slate-400 font-mono">Waiting for scanner trigger...</div>
          )}
        </div>
      </div>

      {/* Auxiliary Focus Input for Reliable Keyboard Interception */}
      <div className="bg-slate-50 dark:bg-slate-900/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            Scanner Input Buffer
          </span>
          <span className="text-[11px] text-slate-400">Auto-focused for instant scanning</span>
        </div>

        <input
          ref={inputBufferRef}
          type="text"
          placeholder="Point scanner at barcode and press the trigger..."
          className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono text-xs focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all placeholder:text-slate-400"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              const val = e.currentTarget.value.trim();
              if (val && onManualSubmit) {
                onManualSubmit(val);
                e.currentTarget.value = '';
              }
            }
          }}
        />

        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Tip: Most handheld scanners automatically append an <kbd className="px-1 py-0.5 bg-slate-200 dark:bg-slate-800 rounded font-mono text-[10px]">Enter</kbd> key after barcode data. StockFlow detects both auto-enter and rapid bursts.
        </p>
      </div>

      {/* Hardware Guidance / Instructions Accordion */}
      <div className="p-3.5 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/40 text-xs space-y-1.5 text-blue-900 dark:text-blue-200">
        <div className="flex items-center gap-1.5 font-bold">
          <HelpCircle className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          <span>{isUsb ? 'USB Scanner Setup Help' : 'Bluetooth Pairing Guide'}</span>
        </div>
        <ul className="list-disc list-inside space-y-1 text-[11px] text-blue-800/90 dark:text-blue-300/80">
          {isUsb ? (
            <>
              <li>Connect any standard USB 1D/2D barcode gun or desktop omnidirectional scanner.</li>
              <li>No proprietary drivers needed — StockFlow captures high-speed keyboard HID packets directly.</li>
              <li>Continuous scanning is enabled: each scan automatically finds the product and adds/increments stock.</li>
            </>
          ) : (
            <>
              <li>Turn on your Bluetooth scanner in HID / Keyboard Mode (refer to scanner user manual).</li>
              <li>Open your device Bluetooth Settings (Windows / macOS / iPadOS / Android) and pair the scanner.</li>
              <li>Once paired, pull the trigger in StockFlow to immediately lookup and bill products.</li>
            </>
          )}
        </ul>
      </div>
    </div>
  );
};
