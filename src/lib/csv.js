import Papa from 'papaparse';
import { normalizeFinanceRecord } from './finance.js';

export function parseCsvText(text, normalizer = (row) => row) {
  const parsed = Papa.parse(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (header) => header.trim()
  });

  if (parsed.errors.length) {
    const firstError = parsed.errors[0];
    throw new Error(`CSV parse error on row ${firstError.row || 1}: ${firstError.message}`);
  }

  return parsed.data.map(normalizer).filter(Boolean);
}

export async function parseFinanceCsvFile(file) {
  const text = await file.text();
  return parseCsvText(text, normalizeFinanceRecord);
}

export async function parseTransactionCsvFile(file) {
  const text = await file.text();
  return parseCsvText(text);
}

export function toCsv(rows) {
  return Papa.unparse(rows);
}
