import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test, { before, after } from 'node:test';

/* Fase 4.2.4 — visibilidade, edição e isolamento das transações importadas, gasto por
   categoria real e histórico mensal derivado das importações. Dados 100% fictícios. */

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mertilo-tx-visibility-'));
process.env.MERTILO_DATA_DIR = root;
process.env.MERTILO_DB_PATH = path.join(root, 'mertilo.db');
process.env.NODE_ENV = 'test';

const { default: app } = await import('../app.js');
const { initializeDatabase, shutdownDatabase } = await import('../database/index.js');
const { authService } = await import('../services/auth.service.js');
const { usersRepository } = await import('../repositories/users.repository.js');
const { categoryService } = await import('../services/category.service.js');
const { readUserData } = await import('../data/store.js');
const { confirmCsvImport } = await import('../services/csv-import.service.js');

const A = 'user-a-txvis';
const B = 'user-b-txvis';
let server: http.Server;
let baseUrl = '';
let tokenA = '';
let tokenB = '';
let moradiaId = '';
let batchId = '';

const record = (userId: string, id: string, date: string, description: string, value: number, type: 'entrada' | 'saída' | 'transferencia', category: string) => ({
  userId, id, date, description, normalizedDescription: description.toLowerCase(), originalDescription: description,
  value, type, category, subcategory: category, confidence: 1, source: 'test', status: 'importado', line: 2,
  importSource: 'csv_import', importedAt: new Date().toISOString(),
});

async function request(route: string, options: RequestInit = {}) {
  const response = await fetch(`${baseUrl}${route}`, { ...options, headers: { 'content-type': 'application/json', ...(options.headers || {}) } });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}
const auth = (token: string, method = 'GET', body?: unknown): RequestInit => ({
  method, headers: { authorization: `Bearer ${token}` }, ...(body === undefined ? {} : { body: JSON.stringify(body) }),
});

async function login(id: string, email: string) {
  const bcryptModule = await import('bcryptjs');
  const bcrypt = (bcryptModule as any).default ?? bcryptModule;
  usersRepository.create({ id, name: id, email, password_hash: await bcrypt.hash('Password123!', 4), is_verified: true });
  return (await authService.login(email, 'Password123!')).token;
}

before(async () => {
  await initializeDatabase();
  server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  tokenA = await login(A, 'a-txvis@example.com');
  tokenB = await login(B, 'b-txvis@example.com');
  moradiaId = (await categoryService.create('Moradia', '#8B5CF6', 0.3, A)).id;
  // category.repository gera o id com Date.now(): evita colisão de PK na mesma milissegundo.
  await new Promise((resolve) => setTimeout(resolve, 5));
  await categoryService.create('Lazer', '#f59e0b', 0.1, A);
  const imported = confirmCsvImport({
    userId: A,
    records: [
      record(A, 'a-salario', '2026-11-05', 'SALARIO EMPRESA', 5000, 'entrada', 'Salário'),
      record(A, 'a-aluguel', '2026-11-10', 'ALUGUEL', -1500, 'saída', 'moradia '),
      record(A, 'a-mercado', '2026-12-02', 'SUPERMERCADO', -350.5, 'saída', 'Alimentação'),
      record(A, 'a-pix', '2026-12-03', 'PIX PROPRIO', -200, 'transferencia', 'Transferências'),
    ] as any,
  });
  batchId = imported.historyId;
  confirmCsvImport({ userId: B, records: [record(B, 'b-uber', '2026-12-04', 'UBER', -42.9, 'saída', 'Transporte')] as any });
});

after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  shutdownDatabase?.();
  fs.rmSync(root, { recursive: true, force: true });
});

test('01 GET /financas devolve as 4 transações persistidas do usuário A (reload = nova leitura)', async () => {
  const first = await request('/api/financas', auth(tokenA));
  const second = await request('/api/financas', auth(tokenA));
  assert.equal(first.status, 200);
  assert.deepEqual(first.body.importedTransactions.map((t: any) => t.id).sort(), ['a-aluguel', 'a-mercado', 'a-pix', 'a-salario']);
  assert.deepEqual(second.body.importedTransactions, first.body.importedTransactions);
});

test('02 usuário B vê somente as próprias transações', async () => {
  const b = await request('/api/financas', auth(tokenB));
  assert.deepEqual(b.body.importedTransactions.map((t: any) => t.id), ['b-uber']);
  assert.equal(b.body.categorias.some((c: any) => c.nome === 'Moradia'), false);
  assert.equal(b.body.historico.every((h: any) => !String(h.id).includes(A)), true);
});

test('03 gasto é associado à categoria real (id/cor preservados), ignora caixa/espaços e não duplica', async () => {
  const { body } = await request('/api/financas', auth(tokenA));
  const moradia = body.categorias.filter((c: any) => c.nome.trim().toLowerCase() === 'moradia');
  assert.equal(moradia.length, 1);
  assert.equal(moradia[0].id, moradiaId);
  assert.equal(moradia[0].cor, '#8B5CF6');
  assert.equal(moradia[0].gasto, 1500);
});

test('04 categoria real sem despesas traz gasto 0; categoria só importada continua sintética', async () => {
  const { body } = await request('/api/financas', auth(tokenA));
  assert.equal(body.categorias.find((c: any) => c.nome === 'Lazer').gasto, 0);
  const alimentacao = body.categorias.find((c: any) => c.nome === 'Alimentação');
  assert.match(alimentacao.id, /^imported-/);
  assert.equal(alimentacao.gasto, 350.5);
  // receitas e transferências não entram no gasto por categoria
  assert.equal(body.categorias.some((c: any) => c.nome === 'Salário' || c.nome === 'Transferências'), false);
});

test('05 histórico mensal derivado das importações chega ao cliente, sem userId e só do próprio usuário', async () => {
  const { body } = await request('/api/financas', auth(tokenA));
  assert.deepEqual(body.historico.map((h: any) => h.mes), ['2026-12', '2026-11']);
  const dec = body.historico.find((h: any) => h.mes === '2026-12');
  assert.equal(dec.totalContas, 350.5);
  assert.equal('userId' in dec, false);
});

test('06 resumo: saldo = entradas − saídas (transferência fora do cálculo)', async () => {
  const { body } = await request('/api/financas', auth(tokenA));
  assert.equal(body.summary.saldoTotal, 5000 - 1500 - 350.5);
});

test('07 PATCH altera categoria e descrição, persiste e refaz o gasto por categoria', async () => {
  const r = await request('/api/financas/importacao/transaction/a-mercado', auth(tokenA, 'PATCH', { category: 'Lazer', description: ' MERCADO DO BAIRRO ' }));
  assert.equal(r.status, 200);
  assert.equal(r.body.transaction.category, 'Lazer');
  assert.equal(r.body.transaction.description, 'MERCADO DO BAIRRO');
  assert.equal(r.body.transaction.value, -350.5);
  const stored = readUserData(A).importedTransactions.find((t: any) => t.id === 'a-mercado');
  assert.ok(stored);
  assert.equal(stored.category, 'Lazer');
  const batch = readUserData(A).importHistory.find((b: any) => b.id === batchId);
  assert.ok(batch);
  assert.equal(batch.transactions.find((t: any) => t.id === 'a-mercado')?.category, 'Lazer');
  const { body } = await request('/api/financas', auth(tokenA));
  const lazer = body.categorias.find((c: any) => c.nome === 'Lazer');
  assert.equal(lazer.gasto, 350.5);
  assert.equal(body.categorias.some((c: any) => c.nome === 'Alimentação'), false);
  assert.equal(body.summary.saldoTotal, 5000 - 1500 - 350.5);
});

test('08 PATCH por outro usuário é negado (404) e não altera nada', async () => {
  const r = await request('/api/financas/importacao/transaction/a-aluguel', auth(tokenB, 'PATCH', { category: 'Hackeado' }));
  assert.equal(r.status, 404);
  assert.equal(readUserData(A).importedTransactions.find((t: any) => t.id === 'a-aluguel')?.category, 'moradia ');
});

test('09 PATCH exige autenticação e valida entrada', async () => {
  assert.equal((await request('/api/financas/importacao/transaction/a-aluguel', { method: 'PATCH', body: JSON.stringify({ category: 'X' }) })).status, 401);
  const url = '/api/financas/importacao/transaction/a-aluguel';
  assert.equal((await request(url, auth(tokenA, 'PATCH', {}))).status, 400);
  assert.equal((await request(url, auth(tokenA, 'PATCH', { category: '   ' }))).status, 400);
  assert.equal((await request(url, auth(tokenA, 'PATCH', { category: 42 }))).status, 400);
  assert.equal((await request(url, auth(tokenA, 'PATCH', { description: 'x'.repeat(201) }))).status, 400);
  assert.equal((await request(url, auth(tokenA, 'PATCH', { category: 'y'.repeat(81) }))).status, 400);
  assert.equal((await request('/api/financas/importacao/transaction/inexistente', auth(tokenA, 'PATCH', { category: 'X' }))).status, 404);
});

test('10 PATCH não permite alterar valor, tipo ou dono', async () => {
  const r = await request('/api/financas/importacao/transaction/a-aluguel', auth(tokenA, 'PATCH', { category: 'Moradia', value: 1, type: 'entrada', userId: B }));
  assert.equal(r.status, 200);
  const stored = readUserData(A).importedTransactions.find((t: any) => t.id === 'a-aluguel');
  assert.ok(stored);
  assert.equal(stored.value, -1500);
  assert.equal(stored.type, 'saída');
  assert.equal(stored.userId, A);
});

test('11 DELETE por B é negado; DELETE por A remove, recalcula saldo e histórico', async () => {
  assert.equal((await request('/api/financas/importacao/transaction/a-salario', auth(tokenB, 'DELETE'))).status, 404);
  assert.equal((await request('/api/financas/importacao/transaction/a-salario', auth(tokenA, 'DELETE'))).status, 200);
  const { body } = await request('/api/financas', auth(tokenA));
  assert.equal(body.importedTransactions.some((t: any) => t.id === 'a-salario'), false);
  assert.equal(body.summary.saldoTotal, -1500 - 350.5);
  assert.equal(body.historico.find((h: any) => h.mes === '2026-11').rendaTotal, 0);
});
