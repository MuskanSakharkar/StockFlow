import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { Loader2, ZoomIn, ZoomOut, RotateCcw, AlertCircle, Maximize2 } from 'lucide-react';

// Setup pdfjs worker cleanly
if (typeof window !== 'undefined' && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.min.mjs',
      import.meta.url
    ).toString();
  } catch {
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;
  }
}

interface PdfPageCanvasProps {
  pdfDoc: any;
  pageNum: number;
  zoom: number;
}

const PdfPageCanvas: React.FC<PdfPageCanvasProps> = ({ pdfDoc, pageNum, zoom }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isPageRendering, setIsPageRendering] = useState<boolean>(true);
  const renderTaskRef = useRef<any>(null);

  useEffect(() => {
    let isCancelled = false;

    const renderPage = async () => {
      if (!pdfDoc || !canvasRef.current) return;
      setIsPageRendering(true);

      // Cancel previous render task if active
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {}
      }

      try {
        const page = await pdfDoc.getPage(pageNum);
        if (isCancelled || !canvasRef.current) return;

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Base A4 scale: at zoom 1.0, scale is 1.15
        const baseViewport = page.getViewport({ scale: 1.15 * zoom });
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2.5);

        canvas.width = Math.floor(baseViewport.width * pixelRatio);
        canvas.height = Math.floor(baseViewport.height * pixelRatio);
        canvas.style.width = `${Math.floor(baseViewport.width)}px`;
        canvas.style.height = `${Math.floor(baseViewport.height)}px`;

        ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

        const renderContext = {
          canvasContext: ctx,
          viewport: baseViewport,
        };

        const renderTask = page.render(renderContext);
        renderTaskRef.current = renderTask;

        await renderTask.promise;
        if (!isCancelled) {
          setIsPageRendering(false);
        }
      } catch (err: any) {
        if (err?.name !== 'RenderingCancelledException' && !isCancelled) {
          console.error(`Error rendering page ${pageNum}:`, err);
          setIsPageRendering(false);
        }
      }
    };

    renderPage();

    return () => {
      isCancelled = true;
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {}
      }
    };
  }, [pdfDoc, pageNum, zoom]);

  return (
    <div className="flex flex-col items-center max-w-full">
      <div className="relative bg-white rounded-lg shadow-md border border-slate-300 dark:border-slate-800 overflow-hidden max-w-full">
        <canvas ref={canvasRef} className="block bg-white max-w-full touch-pan-x touch-pan-y" />
        {isPageRendering && (
          <div className="absolute inset-0 bg-white/70 dark:bg-slate-900/70 flex items-center justify-center backdrop-blur-2xs">
            <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
          </div>
        )}
      </div>
      {pdfDoc?.numPages > 1 && (
        <span className="text-[10px] text-slate-400 font-semibold mt-1.5">
          Page {pageNum} of {pdfDoc.numPages}
        </span>
      )}
    </div>
  );
};

interface PdfCanvasViewerProps {
  arrayBuffer: ArrayBuffer | null;
  isLoading: boolean;
}

export const PdfCanvasViewer: React.FC<PdfCanvasViewerProps> = ({ arrayBuffer, isLoading }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState<number>(1.0);
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [isDocLoading, setIsDocLoading] = useState<boolean>(false);
  const [renderError, setRenderError] = useState<string | null>(null);

  // Auto-calculate fit zoom based on container width
  const calculateFitZoom = useCallback(() => {
    if (!containerRef.current) return 1.0;
    const containerWidth = containerRef.current.clientWidth;
    // Standard A4 width is 595.28 pt at scale 1.15 = ~684px
    const availableWidth = Math.max(containerWidth - 32, 260);
    const fitScale = availableWidth / 684;
    return Math.min(1.2, Math.max(0.4, Math.round(fitScale * 100) / 100));
  }, []);

  useEffect(() => {
    let isCancelled = false;

    if (!arrayBuffer) {
      setPdfDoc(null);
      return;
    }

    const loadPdfDoc = async () => {
      setIsDocLoading(true);
      setRenderError(null);

      try {
        const loadingTask = pdfjsLib.getDocument({
          data: new Uint8Array(arrayBuffer),
          cMapUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist/cmaps/',
          cMapPacked: true,
        });

        const doc = await loadingTask.promise;
        if (!isCancelled) {
          setPdfDoc(doc);
          setIsDocLoading(false);
          // If on small viewport, auto-fit to container width
          if (window.innerWidth < 640 && containerRef.current) {
            const fit = calculateFitZoom();
            setZoom(fit);
          }
        }
      } catch (err: any) {
        if (!isCancelled) {
          console.error('Error loading PDF document:', err);
          setRenderError(err?.message || 'Could not load PDF document.');
          setIsDocLoading(false);
        }
      }
    };

    loadPdfDoc();

    return () => {
      isCancelled = true;
    };
  }, [arrayBuffer, calculateFitZoom]);

  const handleZoomIn = () => {
    setZoom((z) => Math.min(2.0, Math.round((z + 0.15) * 100) / 100));
  };

  const handleZoomOut = () => {
    setZoom((z) => Math.max(0.4, Math.round((z - 0.15) * 100) / 100));
  };

  const handleResetZoom = () => {
    setZoom(1.0);
  };

  const handleFitWidth = () => {
    const fit = calculateFitZoom();
    setZoom(fit);
  };

  const numPages = pdfDoc?.numPages || 0;

  return (
    <div className="flex flex-col h-full w-full max-w-full">
      {/* Zoom & Document Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-slate-200/70 dark:bg-slate-800/90 border-b border-slate-300 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="font-semibold text-[11px] sm:text-xs">Zoom:</span>
          <div className="inline-flex items-center rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 p-0.5 shadow-2xs">
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={zoom <= 0.4 || isLoading || isDocLoading}
              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer"
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-1.5 sm:px-2 text-[10px] sm:text-[11px] font-mono font-medium min-w-[38px] text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={handleZoomIn}
              disabled={zoom >= 2.0 || isLoading || isDocLoading}
              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer"
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            type="button"
            onClick={handleFitWidth}
            className="px-1.5 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 bg-white dark:bg-slate-900 rounded-lg border border-slate-300 dark:border-slate-700 transition-colors cursor-pointer flex items-center gap-1"
            title="Fit to Width"
          >
            <Maximize2 className="w-3 h-3" />
            <span className="hidden xs:inline">Fit</span>
          </button>
          <button
            type="button"
            onClick={handleResetZoom}
            className="p-1 text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer"
            title="Reset Zoom (100%)"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="text-[10px] sm:text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {numPages > 0 ? (
            <span>
              {numPages} {numPages === 1 ? 'Page' : 'Pages'} (A4 Portrait)
            </span>
          ) : (
            <span>A4 Document Preview</span>
          )}
        </div>
      </div>

      {/* Scrollable Canvas Viewport */}
      <div
        ref={containerRef}
        className="flex-1 w-full overflow-auto p-2 sm:p-4 flex flex-col items-center gap-4 sm:gap-6 bg-slate-200/50 dark:bg-slate-950/80 shadow-inner min-h-[360px] sm:min-h-[440px] max-h-[58vh] sm:max-h-[62vh] touch-pan-x touch-pan-y"
      >
        {isLoading || isDocLoading ? (
          <div className="my-auto flex flex-col items-center justify-center space-y-3 py-16">
            <Loader2 className="w-9 h-9 text-blue-600 animate-spin" />
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Rendering commercial A4 tax invoice preview...
            </p>
          </div>
        ) : renderError ? (
          <div className="my-auto flex flex-col items-center justify-center space-y-2 p-6 text-center max-w-sm">
            <AlertCircle className="w-8 h-8 text-amber-500 mx-auto" />
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Preview Rendering Notice
            </p>
            <p className="text-[11px] text-slate-500">{renderError}</p>
          </div>
        ) : numPages > 0 ? (
          Array.from({ length: numPages }, (_, i) => i + 1).map((pageNum) => (
            <PdfPageCanvas
              key={`${pageNum}-${zoom}`}
              pdfDoc={pdfDoc}
              pageNum={pageNum}
              zoom={zoom}
            />
          ))
        ) : (
          <div className="my-auto flex flex-col items-center justify-center space-y-2 p-6 text-center">
            <p className="text-xs text-slate-500">No document data available to preview.</p>
          </div>
        )}
      </div>
    </div>
  );
};
