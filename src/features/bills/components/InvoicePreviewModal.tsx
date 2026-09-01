import React, { useState, useEffect } from 'react';
import {
  Download,
  Printer,
  Share2,
  RefreshCw,
  Eye,
  FileCheck,
} from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import { Bill, Shop } from '../../../types';
import { invoicePdfGenerator } from '../../../services/pdf/invoicePdfGenerator';
import { useUIStore } from '../../../stores/uiStore';
import { PdfCanvasViewer } from './PdfCanvasViewer';

interface InvoicePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  bill: Bill | null;
  shop: Shop | null;
}

export const InvoicePreviewModal: React.FC<InvoicePreviewModalProps> = ({
  isOpen,
  onClose,
  bill,
  shop,
}) => {
  const { addToast } = useUIStore();
  const [pdfArrayBuffer, setPdfArrayBuffer] = useState<ArrayBuffer | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [isSharing, setIsSharing] = useState(false);

  const generatePreview = () => {
    if (!bill || !shop) return;
    setIsGenerating(true);
    try {
      const buffer = invoicePdfGenerator.getPdfArrayBuffer(bill, shop);
      setPdfArrayBuffer(buffer);
    } catch (err) {
      console.error('Error generating PDF preview buffer:', err);
      addToast({
        type: 'error',
        title: 'Preview Error',
        message: 'Could not generate PDF preview. Please try again.',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  useEffect(() => {
    if (isOpen && bill && shop) {
      generatePreview();
    } else {
      setPdfArrayBuffer(null);
    }
  }, [isOpen, bill?.id, shop?.id, shop?.signature_url]);

  if (!bill || !shop) return null;

  const handleDownload = () => {
    try {
      invoicePdfGenerator.downloadPdf(bill, shop);
      addToast({
        type: 'success',
        title: 'PDF Downloaded',
        message: `Invoice #${bill.invoice_number} downloaded successfully.`,
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Download Failed',
        message: 'Could not download PDF invoice.',
      });
    }
  };

  const handlePrint = async () => {
    setIsPrinting(true);
    try {
      await invoicePdfGenerator.printPdf(bill, shop);
      addToast({
        type: 'info',
        title: 'Printing Invoice',
        message: 'Sent invoice to printer.',
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Print Failed',
        message: 'Could not print invoice.',
      });
    } finally {
      setIsPrinting(false);
    }
  };

  const handleShare = async () => {
    setIsSharing(true);
    try {
      const res = await invoicePdfGenerator.sharePdf(bill, shop);
      if (res.message) {
        addToast({
          type: res.success ? 'success' : 'info',
          title: 'Invoice Share',
          message: res.message,
        });
      }
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Share Failed',
        message: 'Could not share invoice.',
      });
    } finally {
      setIsSharing(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Eye className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-sm font-bold text-slate-900 dark:text-white block truncate">
              A4 Invoice Preview
            </span>
            <p className="text-[11px] text-slate-500 font-normal truncate">
              Invoice #{bill.invoice_number} • Print-Ready Tax Document
            </p>
          </div>
        </div>
      }
      maxWidth="3xl"
    >
      <div className="space-y-3 pt-1">
        {/* Action Toolbar Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-2.5 sm:p-3 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between sm:justify-start gap-2 text-xs text-slate-700 dark:text-slate-300 font-medium">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 text-[11px] font-semibold">
              <FileCheck className="w-3 h-3" />
              Verified A4 Layout
            </span>
            <span className="text-slate-400">•</span>
            <span className="text-[11px] text-slate-500 font-mono">210 × 297 mm</span>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
            <Button
              variant="outline"
              size="sm"
              className="text-xs justify-center"
              onClick={generatePreview}
              disabled={isGenerating}
              leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />}
            >
              Regenerate
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="text-xs justify-center"
              onClick={handleShare}
              disabled={isSharing || isGenerating}
              leftIcon={<Share2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />}
            >
              Share
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="text-xs justify-center"
              onClick={handlePrint}
              disabled={isPrinting || isGenerating}
              leftIcon={<Printer className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />}
            >
              Print
            </Button>
            <Button
              variant="primary"
              size="sm"
              className="text-xs justify-center font-bold"
              onClick={handleDownload}
              disabled={isGenerating}
              leftIcon={<Download className="w-3.5 h-3.5" />}
            >
              Download PDF
            </Button>
          </div>
        </div>

        {/* In-App Direct Canvas Render Frame */}
        <div className="w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 shadow-sm flex flex-col">
          <PdfCanvasViewer arrayBuffer={pdfArrayBuffer} isLoading={isGenerating} />
        </div>

        {/* Footer Info */}
        <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-2.5 pt-1">
          <div className="text-[11px] text-slate-400 text-center sm:text-left leading-relaxed max-w-md">
            Rendered with dynamic shop header, historical snapshot items, and authorized signature.
          </div>
          <Button variant="outline" size="sm" className="w-full sm:w-auto text-xs" onClick={onClose}>
            Close Preview
          </Button>
        </div>
      </div>
    </Modal>
  );
};
