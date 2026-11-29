const { parseCsvPreview, confirmCsvImport, writeUserData, readUserData } = require('./src/services/csv-import.service');

const userId = 'user-repro';
writeUserData(userId, {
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
  console.log(`  ${i+}. id=${tx.id}, desc=${tx.description}, value=${tx.value}, account=${tx.account}, date=${tx.date}, potentialDuplicate=${tx.potentialDuplicate}`);
});
console.log('importHistory length:', data.importHistory.length);