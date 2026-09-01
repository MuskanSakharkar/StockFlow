import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import {
  QrCode,
  AlertCircle,
  Copy,
  Check,
  Smartphone,
  ExternalLink,
  ShieldCheck,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { Shop } from '../../types';
import { upiPaymentService } from '../../services/payment/upiPaymentService';
import { formatCurrency } from '../../lib/utils';
import { useUIStore } from '../../stores/uiStore';

interface DynamicUpiPaymentQrProps {
  shop: Shop | null;
  amount: number;
  invoiceNumber?: string;
  transactionNote?: string;
  size?: 'sm' | 'md' | 'lg';
  showDetails?: boolean;
  className?: string;
}

export const DynamicUpiPaymentQr: React.FC<DynamicUpiPaymentQrProps> = ({
  shop,
  amount,
  invoiceNumber,
  transactionNote,
  size = 'md',
  showDetails = true,
  className = '',
}) => {
  const { addToast } = useUIStore();
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'dynamic' | 'static'>('dynamic');

  const rawUpiId = shop?.upi_id?.trim() || '';
  const merchantName = shop?.upi_merchant_name?.trim() || shop?.name || 'Store Merchant';
  const validation = upiPaymentService.validateUpiId(rawUpiId);
  const isUpiConfigured = validation.isValid;
  const hasStaticQr = Boolean(shop?.static_qr_url);

  const qrPixelSize = size === 'sm' ? 140 : size === 'lg' ? 240 : 190;

  useEffect(() => {
    let isCurrent = true;

    if (!isUpiConfigured || amount <= 0) {
      setQrDataUrl(null);
      return;
    }

    setIsGenerating(true);

    upiPaymentService
      .generateDynamicUpiQrDataUrl(
        {
          upiId: rawUpiId,
          merchantName,
          amount,
          invoiceNumber,
          transactionNote,
        },
        {
          width: qrPixelSize * 2, // 2x density for ultra-crisp display on retina screens
          margin: 1,
        }
      )
      .then((url) => {
        if (isCurrent) {
          setQrDataUrl(url);
          setIsGenerating(false);
        }
      })
      .catch((err) => {
        console.warn('Could not generate dynamic UPI QR:', err);
        if (isCurrent) {
          setIsGenerating(false);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [rawUpiId, merchantName, amount, invoiceNumber, transactionNote, isUpiConfigured, qrPixelSize]);

  const handleCopyUpiId = () => {
    if (!rawUpiId) return;
    navigator.clipboard.writeText(rawUpiId);
    setCopied(true);
    addToast({
      type: 'info',
      title: 'UPI ID Copied',
      message: `${rawUpiId} copied to clipboard.`,
      duration: 2500,
    });
    setTimeout(() => setCopied(false), 2000);
  };

  // Case 1: UPI is NOT configured
  if (!isUpiConfigured && !hasStaticQr) {
    return (
      <div
        className={`p-4 rounded-2xl border border-dashed border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20 text-center space-y-2 ${className}`}
      >
        <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
          <QrCode className="w-5 h-5" />
        </div>
        <div>
          <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
            UPI Payment QR Not Configured
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Configure your shop's UPI ID (VPA) in Settings to enable dynamic amount QR codes.
          </p>
        </div>
        <div className="pt-1">
          <NavLink
            to="/settings"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-blue-600 dark:text-blue-400 hover:text-blue-700 text-xs font-bold shadow-xs hover:border-blue-300 transition-all"
          >
            <span>Open UPI Settings</span>
            <ExternalLink className="w-3 h-3" />
          </NavLink>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3 shadow-xs ${className}`}
      aria-label={`UPI payment QR for ${formatCurrency(amount)}`}
    >
      {/* Header & Tabs */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <Smartphone className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <span>Scan to Pay via UPI</span>
              <span className="px-1.5 py-0.2 rounded-md text-[10px] bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 font-extrabold">
                {formatCurrency(amount)}
              </span>
            </h4>
            <p className="text-[10px] text-slate-500">GPay • PhonePe • Paytm • BHIM • Any UPI App</p>
          </div>
        </div>

        {hasStaticQr && isUpiConfigured && (
          <div className="flex items-center p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg text-[10px] font-semibold">
            <button
              onClick={() => setActiveTab('dynamic')}
              className={`px-2 py-1 rounded-md transition-colors ${
                activeTab === 'dynamic'
                  ? 'bg-white dark:bg-slate-900 text-blue-600 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
              }`}
            >
              Dynamic
            </button>
            <button
              onClick={() => setActiveTab('static')}
              className={`px-2 py-1 rounded-md transition-colors ${
                activeTab === 'static'
                  ? 'bg-white dark:bg-slate-900 text-blue-600 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
              }`}
            >
              Static
            </button>
          </div>
        )}
      </div>

      {/* QR Display Frame */}
      <div className="flex flex-col items-center justify-center py-2">
        <div
          className="p-2.5 rounded-2xl bg-white border border-slate-200 dark:border-slate-700 shadow-xs flex items-center justify-center relative"
          style={{ width: qrPixelSize + 20, height: qrPixelSize + 20 }}
        >
          {isGenerating ? (
            <div className="flex flex-col items-center justify-center space-y-2 text-center">
              <RefreshCw className="w-6 h-6 text-blue-600 animate-spin" />
              <span className="text-[10px] text-slate-400 font-semibold">Generating QR...</span>
            </div>
          ) : activeTab === 'dynamic' && qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt={`UPI Payment QR for ${formatCurrency(amount)}`}
              className="w-full h-full object-contain rounded-lg"
            />
          ) : activeTab === 'static' && shop?.static_qr_url ? (
            <img
              src={shop.static_qr_url}
              alt="Shop Static UPI QR"
              className="w-full h-full object-contain rounded-lg"
            />
          ) : (
            <div className="text-center p-3 text-slate-400 text-xs">
              Unable to render QR code. Please verify UPI ID.
            </div>
          )}
        </div>

        {/* Dynamic Amount Pre-filled Tag */}
        {activeTab === 'dynamic' && isUpiConfigured && (
          <div className="mt-2 text-center">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-100 dark:border-blue-900/60">
              <Sparkles className="w-3 h-3 text-blue-500" />
              <span>Exact Amount Embedded: {formatCurrency(amount)}</span>
            </span>
          </div>
        )}
      </div>

      {/* Merchant & UPI Details */}
      {showDetails && (
        <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-slate-800 text-xs">
          <div className="flex items-center justify-between text-slate-600 dark:text-slate-400 text-[11px]">
            <span>Payee Name:</span>
            <span className="font-semibold text-slate-900 dark:text-slate-200 truncate max-w-[180px]">
              {merchantName}
            </span>
          </div>

          {rawUpiId && (
            <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
              <div className="min-w-0">
                <p className="text-[10px] text-slate-400 font-medium">UPI VPA ID</p>
                <p className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                  {rawUpiId}
                </p>
              </div>

              <button
                type="button"
                onClick={handleCopyUpiId}
                className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-white dark:hover:bg-slate-700 transition-colors shrink-0"
                title="Copy UPI ID"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          )}

          <p className="text-[10px] text-slate-400 text-center leading-relaxed">
            Customer scans QR to open their UPI app with prefilled bill amount. Payment confirmation remains separate.
          </p>
        </div>
      )}
    </div>
  );
};
