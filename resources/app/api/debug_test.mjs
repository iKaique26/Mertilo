import assert from 'node:assert/strict';
import { parseCsvPreview, confirmCsvImport, writeUserData, readUserData } from './src/services/csv-import.service.js';
import { randomUUID } from 'node:crypto';

const userId = 'user-debug';
const testDir = await Bun.mkdir(`/tmp/mertilo-debug-${userId}`, { recursive: true });
globalThis.MERTILO_DATA_DIR = `/tmp/mertilo-debug-${userId}`;
globalThis.MERTILO_DB_PATH = `/tmp/mertilo-debug-${userId}/mertilo.db`;

await writeUserData(userId, {
  salario: 0, contas: [], categorias: [], historico: [], vexpenses: [], importHistory: [], importedTransactions: [],
});

const csvOriginal = [
  'Data;Descricao;Debito;Credito',
  '01/08/2026;Supermercado Extra;120,45;',
  '02/08/2026;Uber;45,90;',
  '05/08/2026;Salario;;5000,00',
].join('\n');

console.log('=== First import ===');
const preview1 = parseCsvPreview(csvOriginal, { userId, fileName: 'agosto.csv' });
console.log('preview1 summary:', JSON.stringify(preview1.summary));
console.log('willImport:', preview1.summary.willImport);

const confirm1 = confirmCsvImport({ userId, fileName: 'agosto.csv', records: preview1.records });
console.log('confirm1 ok:', confirm1.ok);
console.log('confirm1 importedCount:', confirm1.importedCount);

console.log('\n=== Second import (same content, different name) ===');
const preview2 = parseCsvPreview(csvOriginal, { userId, fileName: 'agosto-copia.csv' });
console.log('preview2 summary:', JSON.stringify(preview2.summary));
console.log('duplicates:', preview2.summary.duplicates);
console.log('willImport:', preview2.summary.willImport);

const confirm2 = confirmCsvImport({ userId, fileName: 'agosto-copia.csv', records: preview2.records });
console.log('confirm2 ok:', confirm2.ok);
console.log('confirm2 importedCount:', confirm2.importedCount);
console.log('confirm2 duplicate:', confirm2.duplicate);

console.log('\n=== User data after both imports ===');
const data = readUserData(userId);
console.log('importedTransactions count:', data.importedTransactions.length);
data.importedTransactions.forEach((tx, i) => {
  console.log(`  ${i+1}. id=${tx.id}, desc=${tx.description}, value=${tx.value}, account=${tx.account}, date=${tx.date}, potentialDuplicate=${tx.potentialDuplicate}`);
});
console.log('importHistory length:', data.importHistory.length);

// Show the keys that would be built
console.log('\n=== Debug: matching keys ===');
const existing = data.importedTransactions;
existing.forEach((tx, i) => {
  const acc = tx.account ? String(tx.account).trim().toLowerCase() : '';
  const key = `${String(tx.date).trim().slice(0,10)}|${tx.description.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, ' ').replace(/\s+/g, ' ').trim()}|${Math.abs(tx.value).toFixed(2)}|${acc}`;
  console.log(`  Existing ${i+1}: key=${key}`);
});

preview2.records.forEach((rec, i) => {
  const acc = rec.account ? String(rec.account).trim().toLowerCase() : '';
  const key = `${String(rec.date).trim().slice(0,10)}|${rec.description.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, ' ').replace(/\s+/g, ' ').trim()}|${Math.abs(rec.value).toFixed(2)}|${acc}`;
  console.log(`  New ${i+1}: key=${key}, account=${rec.account}`);
});