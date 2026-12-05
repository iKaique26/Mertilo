import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test, { before, after } from 'node:test';

/* Fase 4.2.5 — integridade financeira: contas pendentes x pagas, saldo realizado, transferências entre
   contas próprias, histórico SQLite+JSON sem duplicidade, deduplicação do importador e isolamento entre
   usuários. Dados 100% fictícios, banco e diretório temporários. */

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mertilo-fin-integrity-'));
process.env.MERTILO_DATA_DIR = root;
process.env.MERTILO_DB_PATH = path.join(root, 'mertilo.db');
process.env.NODE_ENV = 'test';

const { default: app } = await import('../app.js');
const { initializeDatabase, shutdownDatabase } = await import('../database/index.js');
const { authService } = await import('../services/auth.service.js');
const { usersRepository } = await import('../repositories/users.repository.js');
const { readUserData } = await import('../data/store.js');
const { confirmCsvImport, parseCsvPreview, undoCsvImport } = await import('../services/csv-import.service.js');
const { historyService, mergeMonthlyHistorySources } = await import('../services/history.service.js');
const { accountRepository } = await import('../repositories/account.repository.js');

const A = 'user-a-fin';
const B = 'user-b-fin';
const C = 'user-c-fin';
let server: http.Server;
let baseUrl = '';
let tokenA = '';
let tokenB = '';
let tokenC = '';

const record = (userId: string, id: string, date: string, description: string, value: number, type: 'entrada' | 'saída' | 'transferencia', category: string, account?: string) => ({
  userId, id, date, description, normalizedDescription: description.toLowerCase(), originalDescription: description,
  value, type, category, subcategory: category, confidence: 1, source: 'test', status: 'importado', line: 2,
  importSource: 'csv_import', importedAt: new Date().toISOString(), ...(account ? { account } : {}),
});

async function request(route: string, options: RequestInit = {}) {
  const response = await fetch(`${baseUrl}${route}`, { ...options, headers: { 'content-type': 'application/json', ...(options.headers || {}) } });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}
const auth = (token: string, method = 'GET', body?: unknown): RequestInit => ({
  method, headers: { authorization: `Bearer ${token}` }, ...(body === undefined ? {} : { body: JSON.stringify(body) }),
});
const summaryOf = async (token: string) => (await request('/api/financas', auth(token))).body;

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
  tokenA = await login(A, 'a-fin@example.com');
  tokenB = await login(B, 'b-fin@example.com');
  tokenC = await login(C, 'c-fin@example.com');
  // A: saldo realizado de 5.000 (entrada importada); B tem a própria movimentação.
  confirmCsvImport({ userId: A, records: [record(A, 'a-renda', '2026-12-01', 'RECEITA FICTICIA', 5000, 'entrada', 'Receita')] as any });
  confirmCsvImport({ userId: B, records: [record(B, 'b-renda', '2026-12-01', 'RECEITA B', 800, 'entrada', 'Receita')] as any });
});

after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  shutdownDatabase?.();
  fs.rmSync(root, { recursive: true, force: true });
});

let aluguelId = '';
let internetId = '';

/* ---------- A. Contas e saldo ---------- */

test('A1-A3 conta cadastrada nasce pendente, não altera o saldo e aparece como pendente', async () => {
  const before = await summaryOf(tokenA);
  assert.equal(before.summary.saldoTotal, 5000);
  const a = await request('/api/financas/contas', auth(tokenA, 'POST', { nome: 'Aluguel', valor: 180, categoria: 'Moradia' }));
  const b = await request('/api/financas/contas', auth(tokenA, 'POST', { nome: 'Internet', valor: 120, categoria: 'Moradia' }));
  assert.equal(a.status, 201);
  assert.equal(a.body.status, 'pendente');
  aluguelId = a.body.id;
  internetId = b.body.id;
  const after = await summaryOf(tokenA);
  assert.equal(after.summary.saldoTotal, 5000);
  assert.equal(after.summary.despesasImportadas, 0);
  assert.deepEqual(after.summary.contasPendentes, { total: 300, quantidade: 2 });
  assert.equal(after.contas.every((c: any) => c.status === 'pendente'), true);
});

test('A4-A6 pagar registra UMA saída, o saldo cai uma vez e a conta deixa de ser pendente', async () => {
  const paid = await request(`/api/financas/contas/${aluguelId}/pagar`, auth(tokenA, 'POST', { data: '2026-12-10' }));
  assert.equal(paid.status, 200);
  assert.equal(paid.body.jaPaga, false);
  assert.equal(paid.body.conta.status, 'paga');
  assert.equal(paid.body.movimentacao.type, 'saída');
  assert.equal(paid.body.movimentacao.value, 180);
  const data = await summaryOf(tokenA);
  assert.equal(data.summary.saldoTotal, 4820);
  assert.equal(data.summary.despesasImportadas, 180);
  assert.deepEqual(data.summary.contasPendentes, { total: 120, quantidade: 1 });
  assert.equal(data.importedTransactions.filter((t: any) => t.accountId === aluguelId).length, 1);
  const december = data.historico.find((h: any) => h.mes === '2026-12');
  assert.equal(december.totalContas, 180);
  assert.equal(december.rendaTotal, 5000);
  assert.equal(data.summary.gastosPorCategoria.find((c: any) => c.nome === 'Moradia').gasto, 180);
});

test('A7-A8 pagar novamente é idempotente; consultas repetidas e reload não duplicam', async () => {
  const again = await request(`/api/financas/contas/${aluguelId}/pagar`, auth(tokenA, 'POST', { data: '2026-12-11' }));
  assert.equal(again.status, 200);
  assert.equal(again.body.jaPaga, true);
  const first = await summaryOf(tokenA);
  const second = await summaryOf(tokenA);
  assert.deepEqual(second, first);
  assert.equal(first.summary.saldoTotal, 4820);
  assert.equal(first.importedTransactions.filter((t: any) => t.source === 'conta-paga').length, 1);
  // "reload": leitura direta das duas persistências
  assert.equal(readUserData(A).importedTransactions.filter((t: any) => t.accountId === aluguelId).length, 1);
  assert.equal(accountRepository.getById(aluguelId, A)?.status, 'paga');
});

test('A9 editar conta pendente atualiza o compromisso sem tocar no saldo', async () => {
  const r = await request(`/api/financas/contas/${internetId}`, auth(tokenA, 'PUT', { nome: 'Internet fibra', valor: 150 }));
  assert.equal(r.status, 200);
  assert.equal(r.body.status, 'pendente');
  const data = await summaryOf(tokenA);
  assert.equal(data.summary.saldoTotal, 4820);
  assert.deepEqual(data.summary.contasPendentes, { total: 150, quantidade: 1 });
});

test('A9b conta paga: valor não pode mudar; nome/categoria podem; a saída realizada fica intacta; estado não é alterável por PUT', async () => {
  const denied = await request(`/api/financas/contas/${aluguelId}`, auth(tokenA, 'PUT', { valor: 999 }));
  assert.equal(denied.status, 400);
  const ok = await request(`/api/financas/contas/${aluguelId}`, auth(tokenA, 'PUT', { nome: 'Aluguel (pago)', status: 'pendente', paidAt: null }));
  assert.equal(ok.status, 200);
  assert.equal(ok.body.status, 'paga');
  const data = await summaryOf(tokenA);
  assert.equal(data.summary.saldoTotal, 4820);
  assert.equal(data.importedTransactions.find((t: any) => t.accountId === aluguelId).value, 180);
});

test('A10 excluir conta pendente remove o compromisso e não altera o saldo', async () => {
  const created = await request('/api/financas/contas', auth(tokenA, 'POST', { nome: 'Conta temporária', valor: 77 }));
  assert.equal((await request(`/api/financas/contas/${created.body.id}`, auth(tokenA, 'DELETE'))).status, 200);
  const data = await summaryOf(tokenA);
  assert.equal(data.contas.some((c: any) => c.id === created.body.id), false);
  assert.equal(data.summary.saldoTotal, 4820);
});

test('A11 excluir conta já paga preserva a saída realizada; excluir a saída reabre a conta', async () => {
  const created = await request('/api/financas/contas', auth(tokenA, 'POST', { nome: 'Luz', valor: 60, categoria: 'Moradia' }));
  await request(`/api/financas/contas/${created.body.id}/pagar`, auth(tokenA, 'POST', { data: '2026-12-12' }));
  assert.equal((await summaryOf(tokenA)).summary.saldoTotal, 4760);
  // excluir a conta paga não apaga o dinheiro que saiu
  assert.equal((await request(`/api/financas/contas/${created.body.id}`, auth(tokenA, 'DELETE'))).status, 200);
  const afterDelete = await summaryOf(tokenA);
  assert.equal(afterDelete.summary.saldoTotal, 4760);
  assert.equal(afterDelete.importedTransactions.some((t: any) => t.accountId === created.body.id), true);

  // excluir a saída vinculada devolve a conta a pendente (e o saldo ao valor anterior)
  const internet = await request(`/api/financas/contas/${internetId}/pagar`, auth(tokenA, 'POST', { data: '2026-12-13' }));
  assert.equal((await summaryOf(tokenA)).summary.saldoTotal, 4610);
  const del = await request(`/api/financas/importacao/transaction/${internet.body.movimentacao.id}`, auth(tokenA, 'DELETE'));
  assert.equal(del.status, 200);
  const reopened = await summaryOf(tokenA);
  assert.equal(reopened.summary.saldoTotal, 4760);
  assert.equal(reopened.contas.find((c: any) => c.id === internetId).status, 'pendente');
  assert.deepEqual(reopened.summary.contasPendentes, { total: 150, quantidade: 1 });
});

test('A12 pagamento sem data usa a data local de hoje; data inválida é rejeitada', async () => {
  const created = await request('/api/financas/contas', auth(tokenA, 'POST', { nome: 'Seguro', valor: 10 }));
  assert.equal((await request(`/api/financas/contas/${created.body.id}/pagar`, auth(tokenA, 'POST', { data: '2026-02-30' }))).status, 400);
  assert.equal((await summaryOf(tokenA)).contas.find((c: any) => c.id === created.body.id).status, 'pendente');
  const paid = await request(`/api/financas/contas/${created.body.id}/pagar`, auth(tokenA, 'POST', {}));
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  assert.equal(paid.body.movimentacao.date, today);
});

/* ---------- E. Segurança entre usuários ---------- */

test('E1-E4 usuário B não vê, altera, paga nem exclui as contas de A; agregações respeitam o dono', async () => {
  const aluguelOfA = await summaryOf(tokenA);
  assert.equal(aluguelOfA.contas.some((c: any) => c.id === internetId), true);
  const b = await summaryOf(tokenB);
  assert.equal(b.contas.length, 0);
  assert.equal(b.summary.saldoTotal, 800);
  assert.deepEqual(b.summary.contasPendentes, { total: 0, quantidade: 0 });
  assert.equal((await request(`/api/financas/contas/${internetId}`, auth(tokenB))).status, 404);
  assert.equal((await request(`/api/financas/contas/${internetId}`, auth(tokenB, 'PUT', { nome: 'Hack' }))).status, 404);
  assert.equal((await request(`/api/financas/contas/${internetId}/pagar`, auth(tokenB, 'POST', {}))).status, 404);
  assert.equal((await request(`/api/financas/contas/${internetId}`, auth(tokenB, 'DELETE'))).status, 404);
  const stillPending = (await summaryOf(tokenA)).contas.find((c: any) => c.id === internetId);
  assert.equal(stillPending.status, 'pendente');
  assert.equal(stillPending.nome, 'Internet fibra');
  assert.equal(readUserData(B).importedTransactions.some((t: any) => t.accountId === internetId), false);
  assert.equal((await request('/api/financas/contas/x/pagar', { method: 'POST', body: '{}' })).status, 401);
});

test('E5 usuário B não consegue editar nem excluir a saída de pagamento de A', async () => {
  const data = await summaryOf(tokenA);
  const payment = data.importedTransactions.find((t: any) => t.source === 'conta-paga');
  assert.equal((await request(`/api/financas/importacao/transaction/${payment.id}`, auth(tokenB, 'PATCH', { category: 'X' }))).status, 404);
  assert.equal((await request(`/api/financas/importacao/transaction/${payment.id}`, auth(tokenB, 'DELETE'))).status, 404);
});

/* ---------- B. Transferências entre contas próprias ---------- */

const transferCsv = `Data;Descricao;Valor;Conta
05/11/2026;Salario Empresa;3000,00;Nubank
06/11/2026;TRANSFERENCIA PARA POUPANCA;-500,00;Nubank
06/11/2026;TRANSFERENCIA RECEBIDA;500,00;Itau
07/11/2026;Supermercado Extra;-120,00;Nubank`;

test('B1-B4 par saída/entrada entre contas diferentes vira transferência, neutra no saldo, receitas e despesas', async () => {
  const preview = parseCsvPreview(transferCsv, { userId: C, fileName: 'transf.csv' });
  const types = preview.records.map((r) => r.type);
  assert.deepEqual(types, ['entrada', 'transferencia', 'transferencia', 'saída']);
  assert.equal(preview.summary.transfers, 2);
  assert.equal(preview.summary.entries, 1);
  assert.equal(preview.summary.exits, 1);
  confirmCsvImport({ userId: C, records: preview.records, fileName: 'transf.csv' });
  const data = await summaryOf(tokenC);
  assert.equal(data.summary.saldoTotal, 3000 - 120);
  assert.equal(data.summary.receitaRealizada, 3000);
  assert.equal(data.summary.despesasImportadas, 120);
  assert.equal(data.summary.transferenciasTotal, 1000);
  assert.equal(data.summary.gastosPorCategoria.some((c: any) => /Transfer/i.test(c.nome)), false);
  const november = data.historico.find((h: any) => h.mes === '2026-11');
  assert.equal(november.rendaTotal, 3000);
  assert.equal(november.totalContas, 120);
});

test('B5-B7 transferências continuam identificáveis e persistem; reimportar o mesmo extrato não duplica nem recontabiliza', async () => {
  const data = await summaryOf(tokenC);
  assert.equal(data.importedTransactions.filter((t: any) => t.type === 'transferencia').length, 2);
  const again = parseCsvPreview(transferCsv, { userId: C, fileName: 'transf.csv' });
  assert.equal(again.summary.duplicates, 4);
  const result = confirmCsvImport({ userId: C, records: again.records, fileName: 'transf.csv' });
  assert.equal(result.importedCount, 0);
  const reread = await summaryOf(tokenC);
  assert.equal(reread.importedTransactions.length, 4);
  assert.equal(reread.summary.saldoTotal, 2880);
});

test('B8 pareamento entre dois CSVs (um por banco): a perna já importada também vira transferência', async () => {
  const first = parseCsvPreview('Data;Descricao;Valor;Conta\n10/11/2026;PIX ENVIADO;-300,00;Nubank', { userId: A, fileName: 'a1.csv' });
  assert.equal(first.records[0].type, 'saída');
  confirmCsvImport({ userId: A, records: first.records, fileName: 'a1.csv' });
  const before = (await summaryOf(tokenA)).summary;
  const second = parseCsvPreview('Data;Descricao;Valor;Conta\n10/11/2026;PIX RECEBIDO;300,00;Itau', { userId: A, fileName: 'a2.csv' });
  assert.equal(second.records[0].type, 'transferencia');
  confirmCsvImport({ userId: A, records: second.records, fileName: 'a2.csv' });
  const data = await summaryOf(tokenA);
  assert.equal(data.importedTransactions.filter((t: any) => t.description.startsWith('PIX') && t.type === 'transferencia').length, 2);
  assert.equal(data.summary.saldoTotal, before.saldoTotal + 300);
  assert.equal(data.summary.despesasImportadas, before.despesasImportadas - 300);
});

test('B9 sem critério confiável não vira transferência (mesma conta, sem conta, sem redação, grupo ambíguo)', () => {
  const type = (csv: string) => parseCsvPreview(csv, { userId: 'user-neutral', existingRecords: [] }).records.map((r) => r.type);
  assert.deepEqual(type('Data;Descricao;Valor;Conta\n01/11/2026;TRANSFERENCIA X;-50,00;Nubank\n01/11/2026;TRANSFERENCIA Y;50,00;Nubank'), ['saída', 'entrada']);
  assert.deepEqual(type('Data;Descricao;Valor\n01/11/2026;TRANSFERENCIA X;-50,00\n01/11/2026;TRANSFERENCIA Y;50,00'), ['saída', 'entrada']);
  assert.deepEqual(type('Data;Descricao;Valor;Conta\n01/11/2026;Padaria;-50,00;Nubank\n01/11/2026;Freela;50,00;Itau'), ['saída', 'entrada']);
  assert.deepEqual(
    type('Data;Descricao;Valor;Conta\n01/11/2026;PIX A;-50,00;Nubank\n01/11/2026;PIX B;-50,00;Inter\n01/11/2026;PIX C;50,00;Itau'),
    ['saída', 'saída', 'entrada']
  );
});

/* ---------- C. Histórico SQLite + JSON ---------- */

test('C1-C6 histórico: mês só no SQLite, só no JSON, nos dois, meses diferentes, usuários independentes, consultas repetidas', async () => {
  // SQLite-only (2026-01) e mesmo mês nas duas fontes (2026-03); JSON-only (2026-05); distinto (2026-04 só SQLite)
  await historyService.create({ mes: '2026-01', salario: 3000, totalContas: 1000, saldoDisponivel: 2000, distribuicao: [], totalExtras: 0, rendaTotal: 3000, extras: [] }, B);
  await historyService.create({ mes: '2026-03', salario: 3000, totalContas: 1000, saldoDisponivel: 2000, distribuicao: [], totalExtras: 0, rendaTotal: 3000, extras: [] }, B);
  confirmCsvImport({
    userId: B,
    records: [
      record(B, 'b-mar-in', '2026-03-05', 'FREELA', 400, 'entrada', 'Receita'),
      record(B, 'b-mar-out', '2026-03-06', 'MERCADO', -150, 'saída', 'Alimentação'),
      record(B, 'b-mai-out', '2026-05-06', 'FARMACIA', -80, 'saída', 'Saúde'),
    ] as any,
  });
  const first = await summaryOf(tokenB);
  const second = await summaryOf(tokenB);
  assert.deepEqual(second.historico, first.historico);
  const months = first.historico.map((h: any) => h.mes);
  assert.equal(new Set(months).size, months.length, 'uma linha por mês');
  assert.deepEqual(months.filter((m: string) => ['2026-01', '2026-03', '2026-05', '2026-12'].includes(m)), ['2026-12', '2026-05', '2026-03', '2026-01']);
  const jan = first.historico.find((h: any) => h.mes === '2026-01');
  assert.equal(jan.totalContas, 1000);
  const mar = first.historico.find((h: any) => h.mes === '2026-03');
  assert.equal(mar.salario, 3000);
  assert.equal(mar.totalContas, 1150);
  assert.equal(mar.rendaTotal, 3400);
  assert.equal(mar.saldoDisponivel, 2250);
  const may = first.historico.find((h: any) => h.mes === '2026-05');
  assert.equal(may.totalContas, 80);
  // usuário independente não enxerga nem mescla meses de B
  const other = await summaryOf(tokenC);
  assert.equal(other.historico.some((h: any) => ['2026-01', '2026-03', '2026-05'].includes(h.mes)), false);
});

test('C7 mergeMonthlyHistorySources é determinística e ignora ids repetidos', () => {
  const row = (id: string, mes: string, totalContas: number, rendaTotal: number) => ({ id, mes, salario: 0, totalContas, saldoDisponivel: rendaTotal - totalContas, distribuicao: [], totalExtras: 0, rendaTotal, extras: [], criadoEm: 'x' });
  const sql = [row('s1', '2026-02', 10, 100)];
  const json = [row('j1', '2026-02', 5, 20), row('j1', '2026-02', 5, 20), row('j2', '2026-01', 1, 2)];
  const merged = mergeMonthlyHistorySources(sql, json);
  assert.deepEqual(merged.map((m) => [m.id, m.mes, m.totalContas, m.rendaTotal]), [['s1', '2026-02', 15, 120], ['j2', '2026-01', 1, 2]]);
  assert.deepEqual(mergeMonthlyHistorySources(sql, json), merged);
  assert.equal(sql[0].totalContas, 10, 'entradas não são mutadas');
});

/* ---------- D. Importador ---------- */

test('D1-D4 duplicatas: CSV sem coluna de conta reimportado sobre registros com conta; linhas idênticas legítimas', () => {
  const existing = [
    { id: 'e1', date: '2026-08-01', description: 'Supermercado Extra', value: -120.45, account: 'Nubank', duplicateHash: 'Nubank::2026-08-01::120.45::supermercado extra' },
  ];
  const csv = 'Data;Descricao;Debito;Credito\n01/08/2026;Supermercado Extra;120,45;;';
  const result = parseCsvPreview(csv, { userId: 'user-d', existingRecords: existing });
  assert.equal(result.summary.duplicates, 1);
  assert.equal(result.records[0].potentialDuplicate, true);
  // contas conhecidas e diferentes nunca casam
  const other = parseCsvPreview('Data;Descricao;Valor;Conta\n01/08/2026;Supermercado Extra;-120,45;Itau', { userId: 'user-d', existingRecords: existing });
  assert.equal(other.summary.duplicates, 0);
  // duas compras idênticas legítimas: a reimportação reconhece as duas, não só a primeira
  const twice = [
    { id: 't1', date: '2026-08-02', description: 'Cafe', value: -7, account: 'Nubank' },
    { id: 't2', date: '2026-08-02', description: 'Cafe', value: -7, account: 'Nubank' },
  ];
  const sameCsv = 'Data;Descricao;Valor;Conta\n02/08/2026;Cafe;-7,00;Nubank\n02/08/2026;Cafe;-7,00;Nubank\n02/08/2026;Cafe;-7,00;Nubank';
  const reimport = parseCsvPreview(sameCsv, { userId: 'user-d', existingRecords: twice });
  assert.deepEqual(reimport.records.map((r) => r.potentialDuplicate), [true, true, false]);
});

test('D5-D8 integridade do hash, confirmações repetidas/concorrentes e isolamento entre usuários', async () => {
  const csv = 'Data;Descricao;Valor;Conta\n03/09/2026;Supermercado Extra;-45,90;Nubank\n04/09/2026;Salario;3000,00;Nubank';
  const previewA = parseCsvPreview(csv, { userId: 'user-hash-a', fileName: 'h.csv' });
  assert.equal(previewA.records[0].duplicateHash, 'Nubank::2026-09-03::45.90::supermercado extra');
  const [first, second] = await Promise.all([
    Promise.resolve().then(() => confirmCsvImport({ userId: 'user-hash-a', records: previewA.records })),
    Promise.resolve().then(() => confirmCsvImport({ userId: 'user-hash-a', records: previewA.records })),
  ]);
  assert.equal(first.importedCount + second.importedCount, 2, 'somente uma das confirmações grava');
  assert.equal(readUserData('user-hash-a').importedTransactions.length, 2);
  assert.equal(readUserData('user-hash-a').importedTransactions[0].duplicateHash, 'Nubank::2026-09-03::45.90::supermercado extra');
  // o mesmo arquivo de outro usuário é independente: nada é tratado como duplicata
  const previewB = parseCsvPreview(csv, { userId: 'user-hash-b', fileName: 'h.csv' });
  assert.equal(previewB.summary.duplicates, 0);
  confirmCsvImport({ userId: 'user-hash-b', records: previewB.records });
  assert.equal(readUserData('user-hash-b').importedTransactions.length, 2);
  assert.equal(readUserData('user-hash-a').importedTransactions.length, 2);
  // desfazer a importação de A não afeta B
  const batch = readUserData('user-hash-a').importHistory[0];
  assert.equal(undoCsvImport('user-hash-a', batch.id).ok, true);
  assert.equal(readUserData('user-hash-a').importedTransactions.length, 0);
  assert.equal(readUserData('user-hash-b').importedTransactions.length, 2);
});
