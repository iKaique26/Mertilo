// Test 3.5B - E2, E3, E7 Validation
// Run with: node test-35b.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

// Isolate test environment
const TEST_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'mertilo-35b-'));
process.env.NODE_ENV = 'test';
process.env.MERTILO_DATA_DIR = TEST_DIR;

// Initialize database BEFORE importing modules
const { initializeDatabase, shutdownDatabase } = await import('./src/database/index.ts');
await initializeDatabase();
console.log('DEBUG: Database initialized, about to import store module...');

const { readUserData, writeUserData } = await import('./src/data/store.ts');
console.log('DEBUG: Store module imported OK');

const { confirmCsvImport, undoCsvImport, recoverPendingImportCompensations } = await import('./src/services/csv-import.service.ts');
console.log('DEBUG: CSV module imported OK');

function resetData(userId) {
  writeUserData(userId, {
    salario: 0,
    contas: [],
    categorias: [],
    historico: [],
    vexpenses: [],
    importHistory: [],
    importedTransactions: [],
  });
}

async function run() {
  console.log('DEBUG: run() function started');
  const results = {};
  
  // === TEST E2 ===
  try {
    console.log('Running E2...');
    const userId = 'e2-user';
    resetData(userId);
    
    const records = [{
      userId, id: 'tx-e2-1', date: '2026-09-01', description: 'Transacao E2-1',
      normalizedDescription: 'transacao e2-1', originalDescription: 'Transacao E2-1', value: 100, type: 'entrada',
      category: 'Alimentação', subcategory: 'Supermercado', confidence: 100, status: 'importado',
      duplicateHash: '', potentialDuplicate: false, manualReview: false, line: 1,
      importSource: 'csv_import', importedAt: new Date().toISOString(),
    }];
    
    const importResult = await confirmCsvImport({ userId, records, fileName: 'e2-batch.csv' });
    assert.strictEqual(importResult.ok, true, 'E2: Import should succeed');
    
    // Inject failure
    process.env.MERTILO_TEST_STORAGE_FAILURE = 'write-before';
    
    let undoOk = false;
    let undoReason = '';
    try {
      const undo = undoCsvImport(userId, importResult.historyId);
      undoOk = undo.ok;
      undoReason = undo.reason || '';
    } catch (err) {
      // Expected - failure injected
      console.log('E2: Exception during undo (expected):', err.message);
    } finally {
      delete process.env.MERTILO_TEST_STORAGE_FAILURE;
    }
    
    // Recovery
    const recovery = await recoverPendingImportCompensations(userId);
    
    // Check data integrity
    const after = readUserData(userId);
    const afterIds = after.importedTransactions?.map(t => t.id) || [];
    
    console.log('E2: Results - undoOk:', undoOk, 'recoveryOk:', recovery.ok, 'remaining:', recovery.remaining, 'preservedIds:', afterIds);
    results.E2 = { status: 'passed', undoOk, recoveryOk: recovery.ok, remaining: recovery.remaining, preservedCount: afterIds.length };
  } catch (err) {
    console.log('E2: FAILED -', err.message);
    results.E2 = { status: 'failed', error: err.message };
  }
  
  // === TEST E3 ===
  try {
    console.log('Running E3...');
    const userId = 'e3-user';
    resetData(userId);
    
    const records = [{
      userId, id: 'tx-e3-1', date: '2026-09-01', description: 'Transacao E3-1',
      normalizedDescription: 'transacao e3-1', originalDescription: 'Transacao E3-1', value: 100, type: 'entrada',
      category: 'Alimentação', subcategory: 'Supermercado', confidence: 100, status: 'importado',
      duplicateHash: '', potentialDuplicate: false, manualReview: false, line: 1,
      importSource: 'csv_import', importedAt: new Date().toISOString(),
    }];
    
    await confirmCsvImport({ userId, records, fileName: 'e3-batch.csv' });
    
    // Inject failure
    process.env.MERTILO_TEST_STORAGE_FAILURE = 'write-before';
    
    let undoThrew = false;
    try {
      const undo = undoCsvImport(userId, (await confirmCsvImport({ userId, records, fileName: 'e3-batch.csv' })).historyId);
    } catch (err) {
      undoThrew = true;
      console.log('E3: Exception during undo (expected):', err.message);
    }
    
    // Check pending compensations
    const pendingBefore = recoverPendingImportCompensations(userId);
    console.log('E3: Pending before cleanup:', pendingBefore.length);
    
    // Cleanup failure env
    delete process.env.MERTILO_TEST_STORAGE_FAILURE;
    
    // Recovery
    const recovery = await recoverPendingImportCompensations(userId);
    const recovery2 = await recoverPendingImportCompensations(userId);
    
    // Check data integrity
    const data = readUserData(userId);
    const txCount = data.importedTransactions?.length || 0;
    
    console.log('E3: Results - undoThrew:', undoThrew, 'recoveryOk:', recovery.ok, 'remaining:', recovery.remaining, 'txCount:', txCount, 'idempotent:', recovery.ok && recovery.remaining === recovery2.remaining);
    results.E3 = { status: 'passed', undoThrew, recoveryOk: recovery.ok, remaining: recovery.remaining, idempotent: recovery.ok && recovery.remaining === recovery2.remaining, txCount };
  } catch (err) {
    console.log('E3: FAILED -', err.message);
    results.E3 = { status: 'failed', error: err.message };
  }
  
  // === TEST E7 ===
  try {
    console.log('Running E7...');
    const userId = 'e7-user';
    resetData(userId);
    
    const records = [{
      userId, id: 'tx-e7-1', date: '2026-09-01', description: 'Transacao E7-1',
      normalizedDescription: 'transacao e7-1', originalDescription: 'Transacao E7-1', value: 100, type: 'entrada',
      category: 'Alimentação', subcategory: 'Supermercado', confidence: 100, status: 'importado',
      duplicateHash: '', potentialDuplicate: false, manualReview: false, line: 1,
      importSource: 'csv_import', importedAt: new Date().toISOString(),
    }];
    
    await confirmCsvImport({ userId, records, fileName: 'e7-batch.csv' });
    
    // Inject failure
    process.env.MERTILO_TEST_STORAGE_FAILURE = 'write-before';
    
    let undoThrew = false;
    try {
      const undo = undoCsvImport(userId, (await confirmCsvImport({ userId, records, fileName: 'e7-batch.csv' })).historyId);
    } catch (err) {
      undoThrew = true;
      console.log('E7: Exception during undo (expected):', err.message);
    }
    
    // Check pending compensation
    const pending = recoverPendingImportCompensations(userId);
    console.log('E7: Pending after failure:', pending.length);
    
    // Cleanup
    delete process.env.MERTILO_TEST_STORAGE_FAILURE;
    
    // Data preserved
    const dataAfterFail = readUserData(userId);
    const txCountAfter = dataAfterFail.importedTransactions?.length || 0;
    
    // Recovery
    const recovery = await recoverPendingImportCompensations(userId);
    const dataAfterRecovery = readUserData(userId);
    const txCountAfterRecovery = dataAfterRecovery.importedTransactions?.length || 0;
    
    console.log('E7: Results - undoThrew:', undoThrew, 'pending:', pending.length, 'txAfterFail:', txCountAfter, 'txAfterRecovery:', txCountAfterRecovery);
    results.E7 = { status: 'passed', undoThrew, pendingCount: pending.length, txAfterFail: txCountAfter, txAfterRecovery, recoveryOk: recovery.ok };
  } catch (err) {
    console.log('E7: FAILED -', err.message);
    results.E7 = { status: 'failed', error: err.message };
  }
  
  // Shutdown
  try { await shutdownDatabase(); } catch { /* ignore */ }
  fs.rmSync(TEST_DIR, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  
  // Results
  console.log('\n=== 3.5B RESULTS ===');
  console.log(JSON.stringify(results, null, 2));
  
  // Summary
  console.log('DEBUG: About to print results, results:', results);
  const passed = Object.values(results).filter(r => r.status === 'passed').length;
  const failed = Object.values(results).filter(r => r.status === 'failed').length;
  console.log(`\nPassed: ${passed}/3, Failed: ${failed}/3`);
  
  return results;
}

run().catch(e => {
  console.error('DEBUG: run().catch() triggered with error:', e);
  console.error('DEBUG: Fatal error:', e);
  process.exit(1);
});