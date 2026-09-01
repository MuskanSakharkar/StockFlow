import React, { useState, useRef, useEffect } from 'react';
import { Search, ShoppingCart, Loader2, Sparkles, QrCode } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

interface ManualScannerViewProps {
  onSubmit: (code: string) => void;
  isSearching: boolean;
  context?: 'billing' | 'inventory' | 'general';
}

export const ManualScannerView: React.FC<ManualScannerViewProps> = ({
  onSubmit,
  isSearching,
  context = 'billing',
}) => {
  const [inputVal, setInputVal] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputVal.trim()) {
      onSubmit(inputVal.trim());
      setInputVal('');
    }
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
            Enter Barcode Number / SKU / Product Code
          </label>
          <div className="flex gap-2">
            <Input
              ref={inputRef}
              placeholder="e.g. 8901030383921 or SKU-MILK-100"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              leftIcon={<Search className="w-4 h-4 text-slate-400" />}
              className="font-mono text-xs sm:text-sm py-2.5"
              disabled={isSearching}
            />
            <Button
              type="submit"
              size="md"
              disabled={isSearching || !inputVal.trim()}
              leftIcon={
                isSearching ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : context === 'billing' ? (
                  <ShoppingCart className="w-4 h-4" />
                ) : (
                  <Search className="w-4 h-4" />
                )
              }
              className="shrink-0 font-bold px-4"
            >
              {isSearching
                ? 'Looking up...'
                : context === 'billing'
                ? 'Lookup & Add'
                : 'Find Product'}
            </Button>
          </div>
        </div>
      </form>

      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-1.5">
        <div className="font-semibold text-slate-700 dark:text-slate-300">
          Manual Barcode Search Rules:
        </div>
        <ul className="list-disc list-inside space-y-0.5 text-[11px]">
          <li>Supports exact matches on EAN-13, EAN-8, UPC, and custom shop SKUs.</li>
          <li>Case-insensitive prefix &amp; exact barcode searches.</li>
          <li>Active shop isolation ensures only your catalog products are queried.</li>
        </ul>
      </div>
    </div>
  );
};
