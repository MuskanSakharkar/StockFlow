import * as XLSX from 'xlsx';
import { ParsedFileContent } from './importTypes';

export const fileParser = {
  /**
   * Validates if the file format is a supported spreadsheet (.xlsx, .xls, .csv).
   */
  validateFile(file: File): { isValid: boolean; extension: 'xlsx' | 'xls' | 'csv' | null; error?: string } {
    if (!file) {
      return { isValid: false, extension: null, error: 'No file was provided.' };
    }

    const name = file.name.toLowerCase();
    let extension: 'xlsx' | 'xls' | 'csv' | null = null;

    if (name.endsWith('.xlsx')) {
      extension = 'xlsx';
    } else if (name.endsWith('.xls')) {
      extension = 'xls';
    } else if (name.endsWith('.csv')) {
      extension = 'csv';
    }

    if (!extension) {
      return {
        isValid: false,
        extension: null,
        error: 'Unsupported file format. Please select an Excel or CSV file.',
      };
    }

    // Check for empty files
    if (file.size === 0) {
      return {
        isValid: false,
        extension,
        error: 'The selected file is empty (0 bytes).',
      };
    }

    return { isValid: true, extension };
  },

  /**
   * Reads and parses a File object into structured JSON rows, sheet names, and clean headers.
   */
  async parseFile(file: File, selectedSheet?: string): Promise<ParsedFileContent> {
    const validation = this.validateFile(file);
    if (!validation.isValid || !validation.extension) {
      throw new Error(validation.error || 'Unsupported file format. Please select an Excel or CSV file.');
    }

    const arrayBuffer = await file.arrayBuffer();

    let workbook: XLSX.WorkBook;
    try {
      workbook = XLSX.read(arrayBuffer, {
        type: 'array',
        cellDates: true,
        cellNF: false,
        cellText: false,
      });
    } catch (err: any) {
      console.error('Error parsing spreadsheet file:', err);
      throw new Error(
        `Failed to parse ${file.name}. The file may be corrupt or encrypted. Please check the file and try again.`
      );
    }

    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      throw new Error('The workbook contains no sheets.');
    }

    const sheetNames = workbook.SheetNames;
    const activeSheetName = selectedSheet && sheetNames.includes(selectedSheet)
      ? selectedSheet
      : sheetNames[0];

    const worksheet = workbook.Sheets[activeSheetName];
    if (!worksheet) {
      throw new Error(`Worksheet "${activeSheetName}" could not be found.`);
    }

    // Convert sheet to array of rows (headers on first row)
    const rawMatrix: any[][] = XLSX.utils.sheet_to_json(worksheet, {
      header: 1,
      blankrows: false,
      defval: '',
    });

    if (rawMatrix.length === 0) {
      throw new Error(`The sheet "${activeSheetName}" is empty.`);
    }

    // Header row is row 0
    const rawHeaderRow = rawMatrix[0] || [];
    const headers: string[] = [];
    const headerIndices: number[] = [];

    rawHeaderRow.forEach((col: any, idx: number) => {
      const headerStr = String(col || '').trim();
      if (headerStr) {
        headers.push(headerStr);
        headerIndices.push(idx);
      }
    });

    if (headers.length === 0) {
      throw new Error('Could not detect column headers in the first row.');
    }

    // Parse subsequent data rows into Record<header, value> objects
    const rawRows: Record<string, any>[] = [];

    for (let r = 1; r < rawMatrix.length; r++) {
      const row = rawMatrix[r];
      if (!row || row.length === 0) continue;

      // Check if row has at least one non-empty value
      let hasData = false;
      const rowObj: Record<string, any> = {};

      headerIndices.forEach((colIdx, hIdx) => {
        const headerName = headers[hIdx];
        const val = row[colIdx];
        if (val !== undefined && val !== null && String(val).trim() !== '') {
          hasData = true;
          rowObj[headerName] = val;
        } else {
          rowObj[headerName] = '';
        }
      });

      if (hasData) {
        rawRows.push(rowObj);
      }
    }

    if (rawRows.length === 0) {
      throw new Error(`The file contains headers but no data rows.`);
    }

    return {
      fileName: file.name,
      fileSize: file.size,
      fileType: validation.extension,
      sheetNames,
      activeSheet: activeSheetName,
      headers,
      rawRows,
      totalRawRows: rawRows.length,
    };
  },
};
