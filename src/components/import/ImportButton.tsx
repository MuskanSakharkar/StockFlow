import React, { useState, useRef, useEffect } from 'react';
import { Upload, FileSpreadsheet, Download, ChevronDown, FileText } from 'lucide-react';
import { Button } from '../ui/Button';
import { ImportModal } from './ImportModal';
import { ImportEntityType } from '../../services/import/importTypes';
import { templateGenerator } from '../../services/import/templateGenerator';

export interface ImportButtonProps {
  entityType: ImportEntityType;
  entityTitle?: string;
  onSuccess?: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  showDropdown?: boolean;
}

export const ImportButton: React.FC<ImportButtonProps> = ({
  entityType,
  entityTitle,
  onSuccess,
  variant = 'outline',
  size = 'sm',
  className = '',
  showDropdown = true,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <>
      <div className={`relative inline-flex items-center ${className}`} ref={menuRef}>
        <Button
          variant={variant}
          size={size}
          onClick={() => setIsModalOpen(true)}
          className={`flex items-center gap-1.5 ${showDropdown ? 'rounded-r-none border-r-0' : ''}`}
        >
          <Upload className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          <span>Import</span>
        </Button>

        {showDropdown && (
          <Button
            variant={variant}
            size={size}
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="px-1.5 rounded-l-none"
            aria-label="Import Options"
          >
            <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
          </Button>
        )}

        {/* Dropdown Menu */}
        {showDropdown && isMenuOpen && (
          <div className="absolute left-0 sm:left-auto sm:right-0 top-full mt-1.5 w-56 max-w-[calc(100vw-2rem)] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl z-30 py-1.5 text-xs animate-in fade-in zoom-in-95 duration-100">
            <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 dark:border-slate-800">
              Bulk Import Data
            </div>

            <button
              onClick={() => {
                setIsMenuOpen(false);
                setIsModalOpen(true);
              }}
              className="w-full text-left px-3 py-2 flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-slate-700 dark:text-slate-200"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <div>
                <div className="font-semibold">Import Excel / CSV</div>
                <div className="text-[10px] text-slate-400">Upload .xlsx, .xls or .csv</div>
              </div>
            </button>

            <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

            <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Sample Templates
            </div>

            <button
              onClick={() => {
                setIsMenuOpen(false);
                templateGenerator.downloadExcelTemplate(entityType);
              }}
              className="w-full text-left px-3 py-1.5 flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-slate-700 dark:text-slate-200"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600" />
              <span>Download Excel Template</span>
            </button>

            <button
              onClick={() => {
                setIsMenuOpen(false);
                templateGenerator.downloadCsvTemplate(entityType);
              }}
              className="w-full text-left px-3 py-1.5 flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-slate-700 dark:text-slate-200"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>Download CSV Template</span>
            </button>
          </div>
        )}
      </div>

      <ImportModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        entityType={entityType}
        entityTitle={entityTitle}
        onSuccess={onSuccess}
      />
    </>
  );
};
