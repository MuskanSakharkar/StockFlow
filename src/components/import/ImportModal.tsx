import React, { useState, useRef, useEffect } from 'react';
import {
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ArrowRight,
  ArrowLeft,
  Download,
  RefreshCw,
  Info,
  Check,
  ChevronDown,
  Layers,
  FileText,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { useAuthStore } from '../../stores/authStore';
import {
  ImportEntityType,
  ColumnMapping,
  ParsedFileContent,
  ValidationReport,
  ImportExecutionSummary,
  ENTITY_FIELD_DEFINITIONS,
} from '../../services/import/importTypes';
import { fileParser } from '../../services/import/fileParser';
import { dataSanitizer } from '../../services/import/dataSanitizer';
import { templateGenerator } from '../../services/import/templateGenerator';
import { dataImporterService } from '../../services/import/dataImporterService';

export interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  entityType: ImportEntityType;
  entityTitle?: string;
  onSuccess?: () => void;
}

type ImportStep = 'file_select' | 'column_mapping' | 'preview_validation' | 'executing' | 'summary';

export const ImportModal: React.FC<ImportModalProps> = ({
  isOpen,
  onClose,
  entityType,
  entityTitle,
  onSuccess,
}) => {
  const { currentShop, user } = useAuthStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<ImportStep>('file_select');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedContent, setParsedContent] = useState<ParsedFileContent | null>(null);
  const [columnMapping, setColumnMapping] = useState<ColumnMapping>({});
  const [validationReport, setValidationReport] = useState<ValidationReport | null>(null);
  const [importSummary, setImportSummary] = useState<ImportExecutionSummary | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [previewFilter, setPreviewFilter] = useState<'all' | 'valid' | 'update' | 'error' | 'warning'>('all');

  // Progress state
  const [progress, setProgress] = useState<{ current: number; total: number; text: string }>({
    current: 0,
    total: 0,
    text: '',
  });

  const displayTitle = entityTitle || entityType.charAt(0).toUpperCase() + entityType.slice(1);
  const fieldDefs = ENTITY_FIELD_DEFINITIONS[entityType] || [];

  // Reset modal state on open
  useEffect(() => {
    if (isOpen) {
      setStep('file_select');
      setSelectedFile(null);
      setParsedContent(null);
      setColumnMapping({});
      setValidationReport(null);
      setImportSummary(null);
      setErrorMessage(null);
      setIsLoading(false);
    }
  }, [isOpen]);

  /**
   * Triggers native device file browser
   */
  const handleOpenNativePicker = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  /**
   * Handles user file selection from actual device picker
   */
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMessage(null);
    setSelectedFile(file);
    await processSelectedFile(file);
  };

  /**
   * Drag and drop file handling
   */
  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    setErrorMessage(null);
    setSelectedFile(file);
    await processSelectedFile(file);
  };

  /**
   * Reads, parses and auto-maps columns of selected spreadsheet
   */
  const processSelectedFile = async (file: File, targetSheet?: string) => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const parsed = await fileParser.parseFile(file, targetSheet);
      setParsedContent(parsed);

      // Auto-map file headers against known field aliases
      const autoMapping = dataSanitizer.autoMapHeaders(
        parsed.headers,
        fieldDefs.map((d) => ({ key: d.key, aliases: d.aliases }))
      );

      setColumnMapping(autoMapping);
      setStep('column_mapping');
    } catch (err: any) {
      console.error('File parsing error:', err);
      setErrorMessage(err.message || 'Failed to read spreadsheet.');
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Changes active sheet for multi-sheet workbooks
   */
  const handleSheetChange = async (newSheet: string) => {
    if (!selectedFile) return;
    await processSelectedFile(selectedFile, newSheet);
  };

  /**
   * Updates mapping for an individual field
   */
  const handleMappingChange = (fieldKey: string, fileColHeader: string) => {
    setColumnMapping((prev) => {
      const next = { ...prev };
      if (!fileColHeader) {
        delete next[fieldKey];
      } else {
        next[fieldKey] = fileColHeader;
      }
      return next;
    });
  };

  /**
   * Validates parsed spreadsheet rows and opens Preview step
   */
  const handleValidateAndPreview = async () => {
    if (!currentShop || !parsedContent) return;

    // Verify all required fields are mapped
    const missingRequired = fieldDefs.filter((d) => d.required && !columnMapping[d.key]);
    if (missingRequired.length > 0) {
      setErrorMessage(
        `Please map the required field(s): ${missingRequired.map((d) => d.label).join(', ')}`
      );
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const report = await dataImporterService.validateData(
        currentShop.id,
        entityType,
        parsedContent.rawRows,
        columnMapping
      );
      setValidationReport(report);
      setPreviewFilter('all');
      setStep('preview_validation');
    } catch (err: any) {
      console.error('Validation error:', err);
      setErrorMessage(err.message || 'Failed to validate data rows.');
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Executes batch import and records transactions in Supabase
   */
  const handleExecuteImport = async () => {
    if (!currentShop || !validationReport || !parsedContent) return;

    setIsLoading(true);
    setStep('executing');
    setProgress({
      current: 0,
      total: validationReport.rows.filter((r) => r.status !== 'error').length,
      text: 'Starting batch data import...',
    });

    try {
      const summary = await dataImporterService.executeImport(
        currentShop.id,
        user?.id,
        entityType,
        validationReport.rows,
        columnMapping,
        parsedContent.fileName,
        (current, total, text) => {
          setProgress({ current, total, text });
        }
      );

      setImportSummary(summary);
      setStep('summary');

      if (onSuccess && (summary.createdCount > 0 || summary.updatedCount > 0)) {
        onSuccess();
      }
    } catch (err: any) {
      console.error('Import execution error:', err);
      setErrorMessage(err.message || 'Import process encountered an unexpected error.');
      setStep('preview_validation');
    } finally {
      setIsLoading(false);
    }
  };

  // Filtered preview rows
  const displayedPreviewRows = (validationReport?.rows || []).filter((row) => {
    if (previewFilter === 'all') return true;
    if (previewFilter === 'valid') return row.status === 'valid';
    if (previewFilter === 'update') return row.status === 'update';
    if (previewFilter === 'error') return row.status === 'error';
    if (previewFilter === 'warning') return row.status === 'warning';
    return true;
  });

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (step !== 'executing') onClose();
      }}
      maxWidth="4xl"
      title={
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
            <Upload className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Import {displayTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Bulk import via Excel (.xlsx, .xls) or CSV (.csv) with validation &amp; update safety
            </p>
          </div>
        </div>
      }
    >
      {/* Hidden Native File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Workflow Step Bar */}
      <div className="mb-6 flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 text-xs">
        <div className="flex items-center gap-2">
          <span
            className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[11px] ${
              step === 'file_select'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
            }`}
          >
            1
          </span>
          <span className={step === 'file_select' ? 'font-bold text-slate-900 dark:text-white' : 'text-slate-500'}>
            Select File
          </span>
        </div>
        <div className="w-6 h-px bg-slate-200 dark:bg-slate-700" />
        <div className="flex items-center gap-2">
          <span
            className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[11px] ${
              step === 'column_mapping'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
            }`}
          >
            2
          </span>
          <span className={step === 'column_mapping' ? 'font-bold text-slate-900 dark:text-white' : 'text-slate-500'}>
            Map Columns
          </span>
        </div>
        <div className="w-6 h-px bg-slate-200 dark:bg-slate-700" />
        <div className="flex items-center gap-2">
          <span
            className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[11px] ${
              step === 'preview_validation'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
            }`}
          >
            3
          </span>
          <span className={step === 'preview_validation' ? 'font-bold text-slate-900 dark:text-white' : 'text-slate-500'}>
            Preview &amp; Validate
          </span>
        </div>
        <div className="w-6 h-px bg-slate-200 dark:bg-slate-700" />
        <div className="flex items-center gap-2">
          <span
            className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[11px] ${
              step === 'summary'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
            }`}
          >
            4
          </span>
          <span className={step === 'summary' ? 'font-bold text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}>
            Summary
          </span>
        </div>
      </div>

      {/* Global Error Banner */}
      {errorMessage && (
        <div className="mb-4 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-start gap-2.5 animate-in fade-in">
          <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="flex-1">{errorMessage}</div>
          <button
            onClick={() => setErrorMessage(null)}
            className="text-red-500 hover:text-red-700 dark:hover:text-red-300 font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* STEP 1: FILE SELECTION */}
      {step === 'file_select' && (
        <div className="space-y-6">
          {/* Drag & Drop Box */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            onClick={handleOpenNativePicker}
            className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500 dark:hover:border-blue-400 rounded-2xl p-8 sm:p-10 text-center cursor-pointer transition-colors bg-slate-50/60 dark:bg-slate-800/40 group"
          >
            <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center group-hover:scale-105 transition-transform">
              <FileSpreadsheet className="w-7 h-7" />
            </div>
            <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white mb-1">
              Choose Excel or CSV File
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 max-w-md mx-auto">
              Click to browse your device or drag and drop your spreadsheet here. Supports{' '}
              <strong className="font-semibold text-slate-700 dark:text-slate-300">.xlsx</strong>,{' '}
              <strong className="font-semibold text-slate-700 dark:text-slate-300">.xls</strong>, and{' '}
              <strong className="font-semibold text-slate-700 dark:text-slate-300">.csv</strong>.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="pointer-events-none shadow-xs"
            >
              <Upload className="w-4 h-4 mr-1.5 text-blue-600" />
              Browse Device Files
            </Button>
          </div>

          {/* Download Sample Templates Section */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h5 className="text-xs font-bold text-slate-900 dark:text-white">
                  Need a starting format?
                </h5>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Download our pre-formatted {displayTitle} template with valid sample records.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={() => templateGenerator.downloadExcelTemplate(entityType)}
                className="text-xs h-8"
              >
                <Download className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                Excel (.xlsx)
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => templateGenerator.downloadCsvTemplate(entityType)}
                className="text-xs h-8"
              >
                <Download className="w-3.5 h-3.5 mr-1 text-slate-600" />
                CSV (.csv)
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: COLUMN MAPPING */}
      {step === 'column_mapping' && parsedContent && (
        <div className="space-y-5">
          {/* File Meta Header */}
          <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="font-bold text-slate-800 dark:text-slate-200">{parsedContent.fileName}</span>
              <span className="text-slate-400">({(parsedContent.fileSize / 1024).toFixed(1)} KB)</span>
              <Badge variant="outline" className="text-[10px] uppercase">
                {parsedContent.totalRawRows} Rows Found
              </Badge>
            </div>

            {/* Sheet Selector (if multiple sheets exist) */}
            {parsedContent.sheetNames.length > 1 && (
              <div className="flex items-center gap-1.5">
                <span className="text-slate-500 font-medium">Sheet:</span>
                <select
                  value={parsedContent.activeSheet}
                  onChange={(e) => handleSheetChange(e.target.value)}
                  className="px-2 py-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-semibold"
                >
                  {parsedContent.sheetNames.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between text-xs">
            <p className="text-slate-600 dark:text-slate-300">
              Match the columns from your spreadsheet to the corresponding StockFlow fields.
            </p>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
              ✓ {Object.keys(columnMapping).length} / {fieldDefs.length} Fields Mapped
            </span>
          </div>

          {/* Mapping Grid */}
          <div className="max-h-[380px] overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
            {fieldDefs.map((def) => {
              const mappedCol = columnMapping[def.key] || '';
              const isMapped = Boolean(mappedCol);
              const sampleVal = isMapped && parsedContent.rawRows[0]
                ? String(parsedContent.rawRows[0][mappedCol] || '')
                : '';

              return (
                <div
                  key={def.key}
                  className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <div className="min-w-[220px]">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {def.label}
                      </span>
                      {def.required && (
                        <span className="text-[10px] text-red-500 font-bold">*Required</span>
                      )}
                    </div>
                    {def.example && (
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        Format example: <code className="text-slate-600 dark:text-slate-300">{def.example}</code>
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 flex-1 justify-end">
                    {/* Sample preview if mapped */}
                    {sampleVal && (
                      <span className="hidden md:inline-block max-w-[180px] truncate text-[11px] text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md">
                        Sample: {sampleVal}
                      </span>
                    )}

                    {/* Column Select Dropdown */}
                    <div className="relative min-w-[200px] sm:min-w-[240px]">
                      <select
                        value={mappedCol}
                        onChange={(e) => handleMappingChange(def.key, e.target.value)}
                        className={`w-full text-xs font-medium px-3 py-2 rounded-xl border bg-white dark:bg-slate-800 transition-colors appearance-none pr-8 ${
                          isMapped
                            ? 'border-emerald-300 dark:border-emerald-800/60 text-slate-900 dark:text-white'
                            : def.required
                            ? 'border-red-300 dark:border-red-900/60 text-slate-500'
                            : 'border-slate-200 dark:border-slate-700 text-slate-500'
                        }`}
                      >
                        <option value="">-- Do Not Import / Skip --</option>
                        {parsedContent.headers.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Action Navigation */}
          <div className="flex items-center justify-between pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setStep('file_select')}
              disabled={isLoading}
            >
              <ArrowLeft className="w-4 h-4 mr-1" />
              Back
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={handleValidateAndPreview}
              disabled={isLoading}
            >
              {isLoading ? (
                <RefreshCw className="w-4 h-4 animate-spin mr-1.5" />
              ) : (
                <ArrowRight className="w-4 h-4 mr-1.5" />
              )}
              Validate &amp; Preview Rows
            </Button>
          </div>
        </div>
      )}

      {/* STEP 3: PREVIEW & VALIDATION */}
      {step === 'preview_validation' && validationReport && (
        <div className="space-y-5">
          {/* KPI Validation Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <button
              onClick={() => setPreviewFilter('all')}
              className={`p-3 rounded-xl border text-left transition-all ${
                previewFilter === 'all'
                  ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/30'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40'
              }`}
            >
              <span className="text-[11px] text-slate-500 font-semibold block">Total Rows</span>
              <span className="text-lg font-extrabold text-slate-900 dark:text-white">
                {validationReport.totalRows}
              </span>
            </button>

            <button
              onClick={() => setPreviewFilter('valid')}
              className={`p-3 rounded-xl border text-left transition-all ${
                previewFilter === 'valid'
                  ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40'
              }`}
            >
              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold block">
                New Records
              </span>
              <span className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                {validationReport.createCount}
              </span>
            </button>

            <button
              onClick={() => setPreviewFilter('update')}
              className={`p-3 rounded-xl border text-left transition-all ${
                previewFilter === 'update'
                  ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/30'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40'
              }`}
            >
              <span className="text-[11px] text-blue-600 dark:text-blue-400 font-semibold block">
                Existing to Update
              </span>
              <span className="text-lg font-extrabold text-blue-600 dark:text-blue-400">
                {validationReport.updateCount}
              </span>
            </button>

            <button
              onClick={() => setPreviewFilter('error')}
              className={`p-3 rounded-xl border text-left transition-all ${
                previewFilter === 'error'
                  ? 'border-red-500 bg-red-50/50 dark:bg-red-950/30'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40'
              }`}
            >
              <span className="text-[11px] text-red-600 dark:text-red-400 font-semibold block">
                Errors (Skipped)
              </span>
              <span className="text-lg font-extrabold text-red-600 dark:text-red-400">
                {validationReport.errorCount}
              </span>
            </button>
          </div>

          {/* Import Mode Safety Guarantee */}
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 text-blue-600" />
              <span className="text-slate-700 dark:text-slate-300 font-medium">
                <strong>Import Mode:</strong> Add New + Update Existing Records safely in{' '}
                <strong>{currentShop?.name}</strong>.
              </span>
            </div>
            <Badge variant="outline" className="text-[10px] bg-white dark:bg-slate-900">
              RLS Isolated
            </Badge>
          </div>

          {/* Preview Rows Table */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-900">
            <div className="max-h-[320px] overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 sticky top-0 z-10 border-b border-slate-200 dark:border-slate-700 font-bold text-slate-600 dark:text-slate-300">
                  <tr>
                    <th className="p-3 w-14 text-center">Row</th>
                    <th className="p-3">Item / Identifier</th>
                    <th className="p-3">Key Details</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3">Validation Message</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {displayedPreviewRows.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-slate-400">
                        No rows found matching current filter.
                      </td>
                    </tr>
                  ) : (
                    displayedPreviewRows.map((r) => {
                      const data = r.sanitizedData;
                      const titleName = data.name || 'Unnamed Item';
                      const details =
                        entityType === 'products'
                          ? `Price: ₹${data.selling_price || 0} | Stock: ${data.stock_quantity || 0} | SKU: ${data.sku || '—'}`
                          : entityType === 'suppliers' || entityType === 'customers'
                          ? `Phone: ${data.phone || '—'} | GSTIN: ${data.gstin || '—'}`
                          : `Color: ${data.color || '—'}`;

                      return (
                        <tr
                          key={r.rowNumber}
                          className={`hover:bg-slate-50/60 dark:hover:bg-slate-800/40 ${
                            r.status === 'error' ? 'bg-red-50/20 dark:bg-red-950/10' : ''
                          }`}
                        >
                          <td className="p-3 text-center font-semibold text-slate-400">
                            #{r.rowNumber}
                          </td>
                          <td className="p-3 font-bold text-slate-900 dark:text-white max-w-[200px] truncate">
                            {titleName}
                          </td>
                          <td className="p-3 text-slate-600 dark:text-slate-400 font-mono text-[11px]">
                            {details}
                          </td>
                          <td className="p-3 text-center">
                            {r.status === 'valid' && (
                              <Badge variant="success" className="text-[10px]">
                                New
                              </Badge>
                            )}
                            {r.status === 'update' && (
                              <Badge variant="warning" className="text-[10px] bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                                Update
                              </Badge>
                            )}
                            {r.status === 'warning' && (
                              <Badge variant="warning" className="text-[10px]">
                                Warning
                              </Badge>
                            )}
                            {r.status === 'error' && (
                              <Badge variant="danger" className="text-[10px]">
                                Error
                              </Badge>
                            )}
                          </td>
                          <td className="p-3 text-[11px] max-w-[280px]">
                            {r.errors.length > 0 && (
                              <span className="text-red-600 dark:text-red-400 font-semibold block">
                                {r.errors.join('; ')}
                              </span>
                            )}
                            {r.warnings.length > 0 && (
                              <span className="text-amber-600 dark:text-amber-400 block">
                                {r.warnings.join('; ')}
                              </span>
                            )}
                            {r.errors.length === 0 && r.warnings.length === 0 && (
                              <span className="text-emerald-600 dark:text-emerald-400">
                                {r.isUpdate
                                  ? `Matches existing record by ${r.identifierKey}`
                                  : 'Ready to import'}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Action Footer */}
          <div className="flex items-center justify-between pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setStep('column_mapping')}
              disabled={isLoading}
            >
              <ArrowLeft className="w-4 h-4 mr-1" />
              Back to Mapping
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={handleExecuteImport}
              disabled={isLoading || validationReport.validCount + validationReport.updateCount === 0}
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <Check className="w-4 h-4 mr-1.5" />
              Confirm &amp; Import ({validationReport.validCount + validationReport.updateCount} Valid Records)
            </Button>
          </div>
        </div>
      )}

      {/* STEP 4: EXECUTING PROGRESS */}
      {step === 'executing' && (
        <div className="py-12 px-6 text-center space-y-6">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center animate-pulse">
            <RefreshCw className="w-8 h-8 animate-spin" />
          </div>

          <div>
            <h4 className="text-base font-bold text-slate-900 dark:text-white mb-1">
              Importing Data to StockFlow...
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">{progress.text}</p>
          </div>

          {/* Progress Bar */}
          <div className="max-w-md mx-auto">
            <div className="w-full bg-slate-200 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
              <div
                className="bg-blue-600 h-full transition-all duration-300 rounded-full"
                style={{
                  width: `${
                    progress.total > 0
                      ? Math.min(100, Math.round((progress.current / progress.total) * 100))
                      : 0
                  }%`,
                }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-slate-400 mt-2">
              <span>
                {progress.current} of {progress.total} processed
              </span>
              <span>
                {progress.total > 0
                  ? Math.round((progress.current / progress.total) * 100)
                  : 0}
                %
              </span>
            </div>
          </div>
        </div>
      )}

      {/* STEP 5: FINAL RESULT SUMMARY */}
      {step === 'summary' && importSummary && (
        <div className="space-y-6">
          <div className="text-center py-3">
            <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h4 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Import Completed
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Spreadsheet data has been processed and saved into {currentShop?.name}.
            </p>
          </div>

          {/* Stat Metric Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-center">
              <span className="text-[11px] text-slate-500 font-semibold block">Total Rows</span>
              <span className="text-xl font-extrabold text-slate-900 dark:text-white">
                {importSummary.totalRows}
              </span>
            </div>

            <div className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 text-center">
              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold block">
                Created
              </span>
              <span className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
                {importSummary.createdCount}
              </span>
            </div>

            <div className="p-3.5 rounded-xl border border-blue-200 dark:border-blue-900/50 bg-blue-50/50 dark:bg-blue-950/20 text-center">
              <span className="text-[11px] text-blue-600 dark:text-blue-400 font-semibold block">
                Updated
              </span>
              <span className="text-xl font-extrabold text-blue-600 dark:text-blue-400">
                {importSummary.updatedCount}
              </span>
            </div>

            <div className="p-3.5 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/50 dark:bg-red-950/20 text-center">
              <span className="text-[11px] text-red-600 dark:text-red-400 font-semibold block">
                Skipped / Failed
              </span>
              <span className="text-xl font-extrabold text-red-600 dark:text-red-400">
                {importSummary.skippedCount + importSummary.failedCount}
              </span>
            </div>
          </div>

          {/* Detailed Error / Warning Breakdown (if any) */}
          {importSummary.errors.length > 0 && (
            <div className="border border-red-200 dark:border-red-900/60 rounded-xl overflow-hidden bg-red-50/30 dark:bg-red-950/10">
              <div className="px-4 py-2.5 bg-red-100/60 dark:bg-red-900/30 border-b border-red-200 dark:border-red-900/60 text-xs font-bold text-red-800 dark:text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                Error Report ({importSummary.errors.length} failed / skipped rows)
              </div>
              <div className="max-h-[160px] overflow-y-auto divide-y divide-red-100 dark:divide-red-900/30 text-xs p-2">
                {importSummary.errors.map((err, idx) => (
                  <div key={idx} className="p-2 flex items-start gap-2.5">
                    <span className="font-bold text-red-700 dark:text-red-400 shrink-0">
                      Row #{err.rowNumber}:
                    </span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200 shrink-0">
                      {err.itemName} —
                    </span>
                    <span className="text-red-600 dark:text-red-400 flex-1">{err.error}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action Done */}
          <div className="flex justify-end pt-2">
            <Button
              variant="primary"
              size="md"
              onClick={onClose}
              className="bg-blue-600 hover:bg-blue-700 text-white min-w-[120px]"
            >
              Done
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
};
