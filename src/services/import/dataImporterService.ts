import { supabase, isSupabaseConfigured } from '../supabase/client';
import {
  ImportEntityType,
  ColumnMapping,
  ValidatedRow,
  ValidationReport,
  ImportExecutionSummary,
  ENTITY_FIELD_DEFINITIONS,
} from './importTypes';
import { dataSanitizer } from './dataSanitizer';
import { inventoryTransactionsService } from '../supabase/inventoryTransactionsService';

export const dataImporterService = {
  /**
   * Validates parsed spreadsheet rows against shop data, resolves relationships,
   * detects existing records for update, and returns a detailed validation report.
   */
  async validateData(
    shopId: string,
    entityType: ImportEntityType,
    rawRows: Record<string, any>[],
    columnMapping: ColumnMapping
  ): Promise<ValidationReport> {
    if (!isSupabaseConfigured || !shopId) {
      throw new Error('Supabase is not configured or active shop is missing.');
    }

    // 1. Fetch active shop records for duplicate detection & relational mapping
    let existingProducts: any[] = [];
    let existingCategories: any[] = [];
    let existingSuppliers: any[] = [];
    let existingCustomers: any[] = [];

    if (entityType === 'products') {
      const [{ data: prods }, { data: cats }, { data: sups }] = await Promise.all([
        supabase
          .from('products')
          .select('id, name, sku, barcode, stock_quantity')
          .eq('shop_id', shopId),
        supabase.from('categories').select('id, name').eq('shop_id', shopId),
        supabase.from('suppliers').select('id, name, gstin, phone').eq('shop_id', shopId),
      ]);
      existingProducts = prods || [];
      existingCategories = cats || [];
      existingSuppliers = sups || [];
    } else if (entityType === 'categories') {
      const { data: cats } = await supabase
        .from('categories')
        .select('id, name, color, icon, description')
        .eq('shop_id', shopId);
      existingCategories = cats || [];
    } else if (entityType === 'suppliers') {
      const { data: sups } = await supabase
        .from('suppliers')
        .select('id, name, gstin, phone, email')
        .eq('shop_id', shopId);
      existingSuppliers = sups || [];
    } else if (entityType === 'customers') {
      const { data: custs } = await supabase
        .from('customers')
        .select('id, name, phone, gstin, email')
        .eq('shop_id', shopId);
      existingCustomers = custs || [];
    }

    const validatedRows: ValidatedRow[] = [];

    let validCount = 0;
    let updateCount = 0;
    let createCount = 0;
    let errorCount = 0;
    let warningCount = 0;

    // Inverted column mapping: { [fieldKey]: fileHeaderName }
    const fieldDefs = ENTITY_FIELD_DEFINITIONS[entityType];

    rawRows.forEach((rawRow, index) => {
      const rowNumber = index + 2; // Row 1 is header row in Excel/CSV
      const errors: string[] = [];
      const warnings: string[] = [];
      const sanitizedData: Record<string, any> = {};

      // Extract each field value based on column mapping
      fieldDefs.forEach((def) => {
        const fileColName = columnMapping[def.key];
        const rawVal = fileColName ? rawRow[fileColName] : undefined;

        if (def.type === 'number') {
          const num = dataSanitizer.parseNumber(rawVal);
          if (num !== null) {
            sanitizedData[def.key] = num;
          } else if (def.required && (rawVal === undefined || rawVal === '')) {
            errors.push(`${def.label} is required and must be a valid number.`);
          }
        } else if (def.type === 'date') {
          const dateStr = dataSanitizer.parseDate(rawVal);
          if (dateStr) {
            sanitizedData[def.key] = dateStr;
          } else if (rawVal !== undefined && String(rawVal).trim() !== '') {
            warnings.push(`Invalid date format for ${def.label} ("${rawVal}"). Skipped date field.`);
          }
        } else if (def.type === 'unit') {
          if (rawVal) {
            sanitizedData[def.key] = dataSanitizer.normalizeUnit(rawVal);
          } else {
            sanitizedData[def.key] = 'piece';
          }
        } else if (def.type === 'email') {
          const str = dataSanitizer.sanitizeString(rawVal);
          if (str) {
            if (dataSanitizer.isValidEmail(str)) {
              sanitizedData[def.key] = str.toLowerCase();
            } else {
              warnings.push(`Invalid email format ("${str}"). Email field was skipped.`);
            }
          }
        } else {
          const str = dataSanitizer.sanitizeString(rawVal);
          if (str) {
            sanitizedData[def.key] = str;
          } else if (def.required) {
            errors.push(`${def.label} is required.`);
          }
        }
      });

      // Special Entity-Specific Validations & Relational Matching
      let isUpdate = false;
      let existingId: string | undefined = undefined;
      let identifierKey: string | undefined = undefined;
      let identifierValue: string | undefined = undefined;

      if (entityType === 'products') {
        const name = sanitizedData.name;
        const sku = sanitizedData.sku;
        const barcode = sanitizedData.barcode;
        const sellingPrice = sanitizedData.selling_price;
        const purchasePrice = sanitizedData.purchase_price;
        const stockQty = sanitizedData.stock_quantity;
        const minStock = sanitizedData.min_stock_level;
        const gstPercent = sanitizedData.gst_percent;

        if (!name || name.trim().length === 0) {
          if (!errors.includes('Product Name is required.')) {
            errors.push('Product Name is required.');
          }
        }

        if (sellingPrice === undefined || sellingPrice === null) {
          if (!errors.some((e) => e.includes('Selling Price'))) {
            errors.push('Selling Price is required and must be numeric.');
          }
        } else if (sellingPrice < 0) {
          errors.push('Selling Price cannot be negative.');
        }

        if (purchasePrice !== undefined && purchasePrice < 0) {
          errors.push('Purchase Price cannot be negative.');
        }

        if (stockQty !== undefined && stockQty < 0) {
          errors.push('Stock Quantity cannot be negative.');
        }

        if (minStock !== undefined && minStock < 0) {
          warnings.push('Min stock level is negative; setting to 0.');
          sanitizedData.min_stock_level = 0;
        }

        if (gstPercent !== undefined) {
          if (gstPercent < 0 || gstPercent > 100) {
            warnings.push(`GST ${gstPercent}% is out of standard range (0-100%); reset to 0%.`);
            sanitizedData.gst_percent = 0;
          }
        }

        // Relational Category Resolution
        const categoryInput = sanitizedData.category;
        if (categoryInput) {
          const matchedCat = existingCategories.find(
            (c) =>
              c.id === categoryInput ||
              c.name.trim().toLowerCase() === String(categoryInput).trim().toLowerCase()
          );
          if (matchedCat) {
            sanitizedData.category_id = matchedCat.id;
          } else {
            warnings.push(
              `Category "${categoryInput}" not found in your shop. Item will be imported with unassigned category.`
            );
            sanitizedData.category_id = null;
          }
        }

        // Relational Supplier Resolution
        const supplierInput = sanitizedData.supplier;
        if (supplierInput) {
          const matchedSup = existingSuppliers.find(
            (s) =>
              s.id === supplierInput ||
              s.name.trim().toLowerCase() === String(supplierInput).trim().toLowerCase() ||
              (s.gstin && s.gstin.toUpperCase() === String(supplierInput).trim().toUpperCase())
          );
          if (matchedSup) {
            sanitizedData.supplier_id = matchedSup.id;
          } else {
            warnings.push(
              `Supplier "${supplierInput}" not found in your shop. Item will be imported with unassigned supplier.`
            );
            sanitizedData.supplier_id = null;
          }
        }

        // Duplicate / Existing Match Detection
        if (sku) {
          const match = existingProducts.find(
            (p) => p.sku && p.sku.trim().toLowerCase() === String(sku).trim().toLowerCase()
          );
          if (match) {
            isUpdate = true;
            existingId = match.id;
            identifierKey = 'SKU';
            identifierValue = sku;
            sanitizedData._previousStock = match.stock_quantity;
          }
        }

        if (!isUpdate && barcode) {
          const match = existingProducts.find(
            (p) => p.barcode && p.barcode.trim().toLowerCase() === String(barcode).trim().toLowerCase()
          );
          if (match) {
            isUpdate = true;
            existingId = match.id;
            identifierKey = 'Barcode';
            identifierValue = barcode;
            sanitizedData._previousStock = match.stock_quantity;
          }
        }

        if (!isUpdate && name) {
          const match = existingProducts.find(
            (p) => p.name.trim().toLowerCase() === String(name).trim().toLowerCase()
          );
          if (match) {
            isUpdate = true;
            existingId = match.id;
            identifierKey = 'Product Name';
            identifierValue = name;
            sanitizedData._previousStock = match.stock_quantity;
          }
        }
      } else if (entityType === 'categories') {
        const name = sanitizedData.name;
        if (!name || name.trim().length === 0) {
          errors.push('Category Name is required.');
        } else {
          const match = existingCategories.find(
            (c) => c.name.trim().toLowerCase() === String(name).trim().toLowerCase()
          );
          if (match) {
            isUpdate = true;
            existingId = match.id;
            identifierKey = 'Category Name';
            identifierValue = name;
          }
        }
      } else if (entityType === 'suppliers') {
        const name = sanitizedData.name;
        const gstin = sanitizedData.gstin;
        const phone = sanitizedData.phone;

        if (!name || name.trim().length === 0) {
          errors.push('Supplier Name is required.');
        }

        if (gstin) {
          const match = existingSuppliers.find(
            (s) => s.gstin && s.gstin.toUpperCase() === String(gstin).trim().toUpperCase()
          );
          if (match) {
            isUpdate = true;
            existingId = match.id;
            identifierKey = 'GSTIN';
            identifierValue = gstin;
          }
        }

        if (!isUpdate && phone) {
          const match = existingSuppliers.find(
            (s) => s.phone && s.phone.replace(/\D/g, '') === String(phone).replace(/\D/g, '')
          );
          if (match) {
            isUpdate = true;
            existingId = match.id;
            identifierKey = 'Phone';
            identifierValue = phone;
          }
        }

        if (!isUpdate && name) {
          const match = existingSuppliers.find(
            (s) => s.name.trim().toLowerCase() === String(name).trim().toLowerCase()
          );
          if (match) {
            isUpdate = true;
            existingId = match.id;
            identifierKey = 'Supplier Name';
            identifierValue = name;
          }
        }
      } else if (entityType === 'customers') {
        const name = sanitizedData.name;
        const phone = sanitizedData.phone;
        const gstin = sanitizedData.gstin;

        if (!name || name.trim().length === 0) {
          errors.push('Customer Name is required.');
        }

        if (phone) {
          const match = existingCustomers.find(
            (c) => c.phone && c.phone.replace(/\D/g, '') === String(phone).replace(/\D/g, '')
          );
          if (match) {
            isUpdate = true;
            existingId = match.id;
            identifierKey = 'Phone';
            identifierValue = phone;
          }
        }

        if (!isUpdate && gstin) {
          const match = existingCustomers.find(
            (c) => c.gstin && c.gstin.toUpperCase() === String(gstin).trim().toUpperCase()
          );
          if (match) {
            isUpdate = true;
            existingId = match.id;
            identifierKey = 'GSTIN';
            identifierValue = gstin;
          }
        }

        if (!isUpdate && name) {
          const match = existingCustomers.find(
            (c) => c.name.trim().toLowerCase() === String(name).trim().toLowerCase()
          );
          if (match) {
            isUpdate = true;
            existingId = match.id;
            identifierKey = 'Customer Name';
            identifierValue = name;
          }
        }
      }

      // Calculate status for preview row
      let status: 'valid' | 'update' | 'error' | 'warning' = 'valid';
      if (errors.length > 0) {
        status = 'error';
        errorCount++;
      } else if (isUpdate) {
        status = 'update';
        updateCount++;
        if (warnings.length > 0) warningCount++;
      } else if (warnings.length > 0) {
        status = 'warning';
        validCount++;
        createCount++;
        warningCount++;
      } else {
        status = 'valid';
        validCount++;
        createCount++;
      }

      validatedRows.push({
        rowNumber,
        status,
        isUpdate,
        existingId,
        identifierKey,
        identifierValue,
        sanitizedData,
        rawRow,
        errors,
        warnings,
      });
    });

    return {
      entityType,
      totalRows: rawRows.length,
      validCount,
      updateCount,
      createCount,
      errorCount,
      warningCount,
      rows: validatedRows,
    };
  },

  /**
   * Executes the import in controlled batches, writing new or updated records
   * into the active shop's Supabase tables with strict RLS and audit transaction logging.
   */
  async executeImport(
    shopId: string,
    userId: string | undefined,
    entityType: ImportEntityType,
    validatedRows: ValidatedRow[],
    columnMapping: ColumnMapping,
    fileName: string,
    onProgress?: (processed: number, total: number, stepText: string) => void
  ): Promise<ImportExecutionSummary> {
    if (!isSupabaseConfigured || !shopId) {
      throw new Error('Supabase is not configured or active shop is missing.');
    }

    // Only process non-error rows
    const processableRows = validatedRows.filter((r) => r.status !== 'error');
    const totalProcessable = processableRows.length;

    const summary: ImportExecutionSummary = {
      totalRows: validatedRows.length,
      createdCount: 0,
      updatedCount: 0,
      failedCount: 0,
      skippedCount: validatedRows.length - totalProcessable,
      warningsCount: 0,
      errors: [],
      warnings: [],
    };

    // Populate errors for pre-skipped rows
    validatedRows
      .filter((r) => r.status === 'error')
      .forEach((r) => {
        const itemName = r.sanitizedData.name || r.identifierValue || `Row ${r.rowNumber}`;
        summary.errors.push({
          rowNumber: r.rowNumber,
          itemName,
          error: r.errors.join(' | '),
        });
      });

    // Populate pre-warnings
    validatedRows.forEach((r) => {
      if (r.warnings.length > 0) {
        summary.warningsCount += r.warnings.length;
        const itemName = r.sanitizedData.name || r.identifierValue || `Row ${r.rowNumber}`;
        r.warnings.forEach((w) => {
          summary.warnings.push({
            rowNumber: r.rowNumber,
            itemName,
            warning: w,
          });
        });
      }
    });

    const batchSize = 10;
    for (let i = 0; i < totalProcessable; i += batchSize) {
      const batch = processableRows.slice(i, i + batchSize);

      for (const row of batch) {
        const data = row.sanitizedData;
        const itemName = data.name || row.identifierValue || `Row ${row.rowNumber}`;

        try {
          if (entityType === 'products') {
            if (row.isUpdate && row.existingId) {
              // 1. Safe Update: Build updates object with only mapped keys present in file
              const updates: Record<string, any> = {
                updated_at: new Date().toISOString(),
              };

              if (columnMapping['name'] && data.name !== undefined) updates.name = data.name;
              if (columnMapping['brand'] && data.brand !== undefined) updates.brand = data.brand || null;
              if (columnMapping['category'] && data.category_id !== undefined) updates.category_id = data.category_id;
              if (columnMapping['supplier'] && data.supplier_id !== undefined) updates.supplier_id = data.supplier_id;
              if (columnMapping['sku'] && data.sku !== undefined) updates.sku = data.sku || null;
              if (columnMapping['barcode'] && data.barcode !== undefined) updates.barcode = data.barcode || null;
              if (columnMapping['hsn_code'] && data.hsn_code !== undefined) updates.hsn_code = data.hsn_code || null;
              if (columnMapping['purchase_price'] && data.purchase_price !== undefined) updates.purchase_price = data.purchase_price;
              if (columnMapping['selling_price'] && data.selling_price !== undefined) updates.selling_price = data.selling_price;
              if (columnMapping['mrp'] && data.mrp !== undefined) updates.mrp = data.mrp || 0;
              if (columnMapping['gst_percent'] && data.gst_percent !== undefined) updates.gst_percent = data.gst_percent;
              if (columnMapping['stock_quantity'] && data.stock_quantity !== undefined) updates.stock_quantity = data.stock_quantity;
              if (columnMapping['min_stock_level'] && data.min_stock_level !== undefined) updates.min_stock_level = data.min_stock_level;
              if (columnMapping['unit'] && data.unit !== undefined) updates.unit = data.unit;
              if (columnMapping['expiry_date'] && data.expiry_date !== undefined) updates.expiry_date = data.expiry_date;
              if (columnMapping['batch_number'] && data.batch_number !== undefined) updates.batch_number = data.batch_number || null;
              if (columnMapping['shelf_location'] && data.shelf_location !== undefined) updates.shelf_location = data.shelf_location || null;
              if (columnMapping['description'] && data.description !== undefined) updates.description = data.description || null;

              const { error: updateErr } = await supabase
                .from('products')
                .update(updates)
                .eq('id', row.existingId)
                .eq('shop_id', shopId);

              if (updateErr) throw updateErr;

              // Record stock change audit if stock was updated
              if (
                columnMapping['stock_quantity'] &&
                data.stock_quantity !== undefined &&
                data._previousStock !== undefined &&
                Number(data.stock_quantity) !== Number(data._previousStock)
              ) {
                const prev = Number(data._previousStock) || 0;
                const next = Number(data.stock_quantity) || 0;
                const diff = next - prev;
                try {
                  await inventoryTransactionsService.recordTransaction(shopId, {
                    productId: row.existingId,
                    productName: data.name || itemName,
                    transactionType: 'import',
                    quantityChange: diff,
                    previousQuantity: prev,
                    newQuantity: next,
                    reason: `Bulk Data Import (${fileName})`,
                    referenceId: data.sku || data.barcode || undefined,
                    userId,
                  });
                } catch (txErr) {
                  console.warn('Could not record import stock transaction:', txErr);
                }
              }

              summary.updatedCount++;
            } else {
              // 2. New Product Creation
              const initialStock = Number(data.stock_quantity) || 0;
              const newProductPayload = {
                shop_id: shopId,
                name: data.name || '',
                brand: data.brand || null,
                category_id: data.category_id || null,
                supplier_id: data.supplier_id || null,
                sku: data.sku || null,
                barcode: data.barcode || null,
                hsn_code: data.hsn_code || null,
                purchase_price: Number(data.purchase_price) || 0,
                selling_price: Number(data.selling_price) || 0,
                mrp: Number(data.mrp) || Number(data.selling_price) || 0,
                gst_percent: Number(data.gst_percent) || 0,
                stock_quantity: initialStock,
                min_stock_level: Number(data.min_stock_level) || 5,
                unit: data.unit || 'piece',
                expiry_date: data.expiry_date || null,
                batch_number: data.batch_number || null,
                shelf_location: data.shelf_location || null,
                description: data.description || null,
                is_favorite: false,
                is_archived: false,
              };

              const { data: createdProduct, error: insertErr } = await supabase
                .from('products')
                .insert(newProductPayload)
                .select('id, name, sku, barcode')
                .single();

              if (insertErr) throw insertErr;

              // Record opening stock transaction if stock > 0
              if (initialStock > 0 && createdProduct) {
                try {
                  await inventoryTransactionsService.recordTransaction(shopId, {
                    productId: createdProduct.id,
                    productName: createdProduct.name,
                    transactionType: 'import',
                    quantityChange: initialStock,
                    previousQuantity: 0,
                    newQuantity: initialStock,
                    reason: `Initial Bulk Import (${fileName})`,
                    referenceId: createdProduct.sku || createdProduct.barcode || undefined,
                    userId,
                  });
                } catch (txErr) {
                  console.warn('Could not record new product transaction:', txErr);
                }
              }

              summary.createdCount++;
            }
          } else if (entityType === 'categories') {
            if (row.isUpdate && row.existingId) {
              const updates: Record<string, any> = {
                updated_at: new Date().toISOString(),
              };
              if (columnMapping['name'] && data.name !== undefined) updates.name = data.name;
              if (columnMapping['description'] && data.description !== undefined) updates.description = data.description || null;
              if (columnMapping['color'] && data.color !== undefined) updates.color = data.color;
              if (columnMapping['icon'] && data.icon !== undefined) updates.icon = data.icon || null;

              const { error } = await supabase
                .from('categories')
                .update(updates)
                .eq('id', row.existingId)
                .eq('shop_id', shopId);

              if (error) throw error;
              summary.updatedCount++;
            } else {
              const { error } = await supabase.from('categories').insert({
                shop_id: shopId,
                name: data.name,
                description: data.description || null,
                color: data.color || '#2563EB',
                icon: data.icon || null,
              });

              if (error) throw error;
              summary.createdCount++;
            }
          } else if (entityType === 'suppliers') {
            if (row.isUpdate && row.existingId) {
              const updates: Record<string, any> = {
                updated_at: new Date().toISOString(),
              };
              if (columnMapping['name'] && data.name !== undefined) updates.name = data.name;
              if (columnMapping['contact_person'] && data.contact_person !== undefined) updates.contact_person = data.contact_person || null;
              if (columnMapping['phone'] && data.phone !== undefined) updates.phone = data.phone || null;
              if (columnMapping['email'] && data.email !== undefined) updates.email = data.email || null;
              if (columnMapping['gstin'] && data.gstin !== undefined) updates.gstin = data.gstin || null;
              if (columnMapping['address'] && data.address !== undefined) updates.address = data.address || null;
              if (columnMapping['notes'] && data.notes !== undefined) updates.notes = data.notes || null;

              const { error } = await supabase
                .from('suppliers')
                .update(updates)
                .eq('id', row.existingId)
                .eq('shop_id', shopId);

              if (error) throw error;
              summary.updatedCount++;
            } else {
              const { error } = await supabase.from('suppliers').insert({
                shop_id: shopId,
                name: data.name,
                contact_person: data.contact_person || null,
                phone: data.phone || null,
                email: data.email || null,
                gstin: data.gstin || null,
                address: data.address || null,
                notes: data.notes || null,
              });

              if (error) throw error;
              summary.createdCount++;
            }
          } else if (entityType === 'customers') {
            if (row.isUpdate && row.existingId) {
              const updates: Record<string, any> = {
                updated_at: new Date().toISOString(),
              };
              if (columnMapping['name'] && data.name !== undefined) updates.name = data.name;
              if (columnMapping['phone'] && data.phone !== undefined) updates.phone = data.phone || null;
              if (columnMapping['email'] && data.email !== undefined) updates.email = data.email || null;
              if (columnMapping['gstin'] && data.gstin !== undefined) updates.gstin = data.gstin || null;
              if (columnMapping['address'] && data.address !== undefined) updates.address = data.address || null;
              if (columnMapping['notes'] && data.notes !== undefined) updates.notes = data.notes || null;

              const { error } = await supabase
                .from('customers')
                .update(updates)
                .eq('id', row.existingId)
                .eq('shop_id', shopId);

              if (error) throw error;
              summary.updatedCount++;
            } else {
              const { error } = await supabase.from('customers').insert({
                shop_id: shopId,
                name: data.name,
                phone: data.phone || null,
                email: data.email || null,
                gstin: data.gstin || null,
                address: data.address || null,
                notes: data.notes || null,
              });

              if (error) throw error;
              summary.createdCount++;
            }
          }
        } catch (rowErr: any) {
          console.error(`Error importing row ${row.rowNumber} (${itemName}):`, rowErr);
          summary.failedCount++;
          summary.errors.push({
            rowNumber: row.rowNumber,
            itemName,
            error: rowErr?.message || 'Database insert/update failure.',
          });
        }
      }

      const processedCount = Math.min(i + batchSize, totalProcessable);
      if (onProgress) {
        onProgress(
          processedCount,
          totalProcessable,
          `Importing records ${processedCount} of ${totalProcessable}...`
        );
      }
    }

    return summary;
  },
};
