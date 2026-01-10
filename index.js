// index.js
// Main entry point for automatic product classification
// Author: Senior Developer
// Description: Reads Excel file, applies HS code mapping and description-based classification logic

const XLSX = require('xlsx');
const path = require('path');
const fs = require('fs');

// Import mapping modules
const hsCodeMapping = require('./mapping_hscode');
const mapByDescription = require('./mapping_by_description');

/**
 * Configuration
 */
const CONFIG = {
  inputFile: 'data_sample.xlsx',  // Input file name
  outputFile: 'data_classified.xlsx',  // Output file name
  sheetName: null,  // Will use first sheet if null
  hsCodeColumn: 'HS Code',  // Column name for HS Code
  descriptionColumn: 'Mô tả hàng hóa',  // Column name for product description
  categoryColumn: 'Phân loại hàng hoá',  // New column name for classification
  logChanges: true  // Enable logging of classification changes
};

/**
 * Logger utility
 */
const logger = {
  info: (msg) => console.log(`[INFO] ${msg}`),
  warn: (msg) => console.warn(`[WARN] ${msg}`),
  error: (msg) => console.error(`[ERROR] ${msg}`),
  success: (msg) => console.log(`[SUCCESS] ${msg}`),
  change: (rowNum, oldCat, newCat, reason) => {
    if (CONFIG.logChanges) {
      console.log(`[CHANGE] Row ${rowNum}: "${oldCat}" → "${newCat}" | Reason: ${reason}`);
    }
  }
};

/**
 * Validates input file existence
 */
function validateInputFile(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Input file not found: ${filePath}`);
  }
  logger.success(`Input file found: ${filePath}`);
}

/**
 * Reads Excel file and returns workbook
 */
function readExcelFile(filePath) {
  try {
    const workbook = XLSX.readFile(filePath, { 
      cellDates: true,
      cellNF: false,
      cellText: false
    });
    logger.success(`Excel file loaded successfully`);
    return workbook;
  } catch (error) {
    logger.error(`Failed to read Excel file: ${error.message}`);
    throw error;
  }
}

/**
 * Gets worksheet from workbook
 */
function getWorksheet(workbook, sheetName = null) {
  const targetSheet = sheetName || workbook.SheetNames[0];
  
  if (!workbook.Sheets[targetSheet]) {
    throw new Error(`Sheet not found: ${targetSheet}`);
  }
  
  logger.info(`Using sheet: ${targetSheet}`);
  return workbook.Sheets[targetSheet];
}

/**
 * Converts worksheet to JSON array of objects
 */
function worksheetToJson(worksheet) {
  const jsonData = XLSX.utils.sheet_to_json(worksheet, {
    raw: false,
    defval: '',
    blankrows: true
  });
  
  logger.info(`Parsed ${jsonData.length} rows from worksheet`);
  return jsonData;
}

/**
 * Finds column index by name (case-insensitive, normalized)
 */
function findColumnIndex(headers, columnName) {
  const normalized = columnName.toLowerCase().trim();
  const index = headers.findIndex(h => 
    h.toLowerCase().trim() === normalized
  );
  return index;
}

/**
 * Inserts new column after specified column
 */
function insertColumnAfter(data, afterColumn, newColumn, defaultValue = '') {
  if (!data || data.length === 0) return data;
  
  const headers = Object.keys(data[0]);
  const afterIndex = findColumnIndex(headers, afterColumn);
  
  if (afterIndex === -1) {
    logger.warn(`Column "${afterColumn}" not found. Adding "${newColumn}" at the end.`);
    // Add at the end
    return data.map(row => ({
      ...row,
      [newColumn]: defaultValue
    }));
  }
  
  // Insert after the specified column
  return data.map(row => {
    const entries = Object.entries(row);
    const newEntries = [
      ...entries.slice(0, afterIndex + 1),
      [newColumn, defaultValue],
      ...entries.slice(afterIndex + 1)
    ];
    return Object.fromEntries(newEntries);
  });
}

/**
 * Classifies product based on HS code mapping
 */
function classifyByHSCode(hsCode) {
  if (!hsCode || hsCode === '') return 'Khác';
  
  // Normalize HS code (remove spaces, special chars)
  const normalizedCode = String(hsCode).replace(/[^0-9]/g, '');
  
  return hsCodeMapping[normalizedCode] || 'Khác';
}

/**
 * Main classification logic
 */
function classifyProducts(data) {
  const stats = {
    total: data.length,
    classified: 0,
    changedByDescription: 0,
    unclassified: 0,
    // Track categories defined in mapping_by_description.js
    categories: {
      'Giấy in, viết': 0,
      'Giấy Tissue': 0,
      'Giấy Carton TP + bán TP': 0,
      'Giấy cuộn Carton lớp sóng': 0,
      'Giấy cuộn Carton lớp mặt': 0,
      'Khác': 0,
      'Giấy vàng mã': 0
    }
  };
  
  logger.info('Starting product classification...');
  
  const classifiedData = data.map((row, index) => {
    const rowNum = index + 2; // +2 because index starts at 0 and row 1 is header
    
    // Get HS Code and Description
    const hsCode = row[CONFIG.hsCodeColumn] || '';
    const description = row[CONFIG.descriptionColumn] || '';
    // Step 1: Classify by HS Code
    let category = classifyByHSCode(hsCode);
    const initialCategory = category;
    
    // Step 2: Review and adjust by description
    if (description) {
      category = mapByDescription(description, category);
      
      if (category !== initialCategory) {
        stats.changedByDescription++;
      }
    }
    
    // Track category counts
    if (stats.categories.hasOwnProperty(category)) {
      stats.categories[category]++;
    }
    
    // Add classification to row
    return {
      ...row,
      [CONFIG.categoryColumn]: category
    };
  });
  
  // Print statistics
  logger.info('─────────────────────────────────────');
  logger.info('Classification Statistics:');
  logger.info(`  Total rows: ${stats.total}`);
  logger.info(`  Classified: ${stats.classified}`);
  logger.info(`  Changed by description: ${stats.changedByDescription}`);
  logger.info(`  Unclassified (Khác): ${stats.unclassified}`);
  logger.info('─────────────────────────────────────');
  logger.info('Category Breakdown (from mapping_by_description.js):');
  Object.entries(stats.categories).forEach(([category, count]) => {
    if (count > 0) {
      logger.info(`  ${category}: ${count}`);
    }
  });
  logger.info('─────────────────────────────────────');
  
  return classifiedData;
}

/**
 * Writes data to Excel file
 */
function writeExcelFile(data, outputPath) {
  try {
    // Create new workbook
    const newWorkbook = XLSX.utils.book_new();
    
    // Convert JSON to worksheet
    const worksheet = XLSX.utils.json_to_sheet(data);
    
    // Auto-size columns
    const colWidths = Object.keys(data[0] || {}).map(key => {
      const maxLength = Math.max(
        key.length,
        ...data.map(row => String(row[key] || '').length)
      );
      return { wch: Math.min(maxLength + 2, 50) };
    });
    worksheet['!cols'] = colWidths;
    
    // Add worksheet to workbook
    XLSX.utils.book_append_sheet(newWorkbook, worksheet, 'Classified Data');
    
    // Write file
    XLSX.writeFile(newWorkbook, outputPath, {
      bookType: 'xlsx',
      type: 'buffer'
    });
    
    logger.success(`Output file created: ${outputPath}`);
  } catch (error) {
    logger.error(`Failed to write Excel file: ${error.message}`);
    throw error;
  }
}

/**
 * Main execution function
 */
function main() {
  try {
    logger.info('═══════════════════════════════════════════════════════');
    logger.info('  AUTOMATIC PRODUCT CLASSIFICATION SYSTEM');
    logger.info('═══════════════════════════════════════════════════════');
    logger.info('');
    
    // Validate and read input file
    const inputPath = path.resolve(CONFIG.inputFile);
    validateInputFile(inputPath);
    
    // Read Excel file
    const workbook = readExcelFile(inputPath);
    const worksheet = getWorksheet(workbook, CONFIG.sheetName);
    
    // Convert to JSON
    let data = worksheetToJson(worksheet);
    
    if (data.length === 0) {
      throw new Error('No data found in worksheet');
    }
    
    // Check required columns
    const headers = Object.keys(data[0]);
    if (!headers.includes(CONFIG.hsCodeColumn)) {
      throw new Error(`Required column not found: ${CONFIG.hsCodeColumn}`);
    }
    if (!headers.includes(CONFIG.descriptionColumn)) {
      logger.warn(`Description column not found: ${CONFIG.descriptionColumn}. Classification will be based on HS Code only.`);
    }
    
    // Insert classification column after HS Code column
    data = insertColumnAfter(data, CONFIG.hsCodeColumn, CONFIG.categoryColumn, '');
    
    // Classify products
    const classifiedData = classifyProducts(data);
    
    // Write output file
    const outputPath = path.resolve(CONFIG.outputFile);
    writeExcelFile(classifiedData, outputPath);
    
    logger.info('');
    logger.success('═══════════════════════════════════════════════════════');
    logger.success('  CLASSIFICATION COMPLETED SUCCESSFULLY!');
    logger.success('═══════════════════════════════════════════════════════');
    
  } catch (error) {
    logger.error('═══════════════════════════════════════════════════════');
    logger.error(`EXECUTION FAILED: ${error.message}`);
    logger.error('═══════════════════════════════════════════════════════');
    process.exit(1);
  }
}

// Execute main function
if (require.main === module) {
  main();
}

// Export for testing
module.exports = {
  classifyByHSCode,
  classifyProducts,
  insertColumnAfter,
  main
};