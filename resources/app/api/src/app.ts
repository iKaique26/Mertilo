import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import YAML from 'yamljs';
import swaggerUi from 'swagger-ui-express';
import accountsRouter from './modules/accounts.js';
import categoriesRouter from './modules/categories.js';
import historyRouter from './modules/history.js';
import salaryRouter from './modules/salary.js';
import vexpensesRouter from './modules/vexpenses.js';
import irpfRouter from './modules/irpf.js';
import financialImportRouter from './modules/financial-import.js';
import authRouter from './routes/auth.js';
import { logger } from './utils/logger.js';
import { requireAuth } from './middleware/auth.middleware.js';
import { globalRateLimiter, authRateLimiter, loginRateLimiter, registerRateLimiter, passwordResetRateLimiter, resendVerificationRateLimiter, uploadRateLimiter } from './middleware/rateLimiter.js';
import { accountService } from './services/account.service.js';
import { categoryService } from './services/category.service.js';
import { historyService, mergeMonthlyHistorySources } from './services/history.service.js';
import { salaryService } from './services/salary.service.js';
import { vehicleExpenseService } from './services/vehicle-expense.service.js';
import { emailService } from './services/email.service.js';
import { readUserData } from './data/store.js';
const normalizeCategoryName = (name: unknown) => String(name ?? '').trim().toLowerCase();
const roundMoney = (value: number) => Number(value.toFixed(2));

/**
 * Regra financeira: o saldo representa apenas o dinheiro efetivamente movimentado.
 *  - Receitas realizadas = movimentações 'entrada'; despesas realizadas = movimentações 'saída'
 *    (inclui contas já pagas, que viram uma saída única ao serem pagas).
 *  - Transferências entre contas próprias ('transferencia') não são receita nem despesa e não alteram o saldo.
 *  - Contas pendentes são compromissos futuros: não reduzem o saldo e aparecem em `contasPendentes`.
 */
function buildFinancialSummary(data: any, contas: any[], salario: number, realCategories: any[] = []) {
  const transactions = Array.isArray(data.importedTransactions) ? data.importedTransactions : [];
  const importedIncome = transactions.filter((item: any) => item.type === 'entrada').reduce((sum: number, item: any) => sum + Math.abs(Number(item.value) || 0), 0);
  const importedExpenses = transactions.filter((item: any) => item.type === 'saída').reduce((sum: number, item: any) => sum + Math.abs(Number(item.value) || 0), 0);
  const transfersTotal = transactions.filter((item: any) => item.type === 'transferencia').reduce((sum: number, item: any) => sum + Math.abs(Number(item.value) || 0), 0);
  const pendingAccounts = contas.filter((item: any) => item.status !== 'paga');
  const pendingTotal = pendingAccounts.reduce((sum: number, item: any) => sum + (Number(item.valor) || 0), 0);
  // Gasto por categoria: somente despesas ('saída'); receitas e transferências não entram.
  // A chave é o nome normalizado, para que "Moradia" e "moradia " somem na mesma categoria.
  const byCategory = new Map<string, { nome: string; gasto: number }>();
  for (const item of transactions) {
    if (item.type !== 'saída') continue;
    const nome = String(item.category || '').trim() || 'Não categorizado';
    const key = normalizeCategoryName(nome);
    const current = byCategory.get(key) || { nome, gasto: 0 };
    current.gasto += Math.abs(Number(item.value) || 0);
    byCategory.set(key, current);
  }
  // Quando existe uma categoria real do usuário com o mesmo nome, o gasto é associado a ela
  // (id, cor e percentual preservados); só categorias sem correspondente continuam sintéticas.
  const realByName = new Map<string, any>(realCategories.map((category: any) => [normalizeCategoryName(category.nome), category]));
  const categories = Array.from(byCategory.entries()).map(([key, { nome, gasto }], index) => {
    const rounded = Number(gasto.toFixed(2));
    const real = realByName.get(key);
    return real
      ? { ...real, gasto: rounded }
      : { id: `imported-${index}-${nome}`, nome, cor: '#6366F1', percentual: 0, gasto: rounded };
  });
  const recentActivity = [...transactions.map((item: any) => ({ id: item.id, type: 'transaction', date: item.date || item.importedAt, description: item.description, value: item.value, category: item.category })), ...((data.importHistory || []).filter((item: any) => item.compensationStatus !== 'incomplete').map((item: any) => ({ id: item.id, type: 'import', date: item.importedAt, description: item.fileName, value: item.summary?.imported || 0 })))]
    .sort((a: any, b: any) => String(b.date).localeCompare(String(a.date))).slice(0, 10);
  return {
    summary: {
      saldoTotal: roundMoney(importedIncome - importedExpenses),
      receitaTotal: salario + importedIncome,
      receitaRealizada: roundMoney(importedIncome),
      despesasImportadas: importedExpenses,
      transferenciasTotal: roundMoney(transfersTotal),
      contasPendentes: { total: roundMoney(pendingTotal), quantidade: pendingAccounts.length },
      gastosPorCategoria: categories,
      atividadeRecente: recentActivity,
    },
  };
}

const __dirname = dirname(fileURLToPath(import.meta.url));
const swaggerDocument = YAML.load(join(__dirname, '..', 'swagger.yaml'));
const app = express();
// Render supplies one trusted proxy hop; local requests use socket IP directly.
app.set('trust proxy', process.env.NODE_ENV === 'production' ? 1 : false);
const allowedOrigins = new Set(['null']);
 // Origins configured via environment variables (can include ports)
 const configuredOrigins = [
   process.env.FRONTEND_URL ?? '',
   process.env.MERTILO_ALLOWED_ORIGIN ?? '',
 ]
   .flatMap((value) => value.split(','))
   .map((origin) => origin.trim())
   .filter(Boolean);
 for (const origin of configuredOrigins) allowedOrigins.add(origin);
 // Common development ports for portability - frontend may run on any port locally
 // These are explicitly allowed without requiring VITE_PORT env var to be set.
 // Production origins are added separately below.
 const commonDevPorts = [3000, 3001, 5000, 5173, 5174, 5175, 8080, 8081, 30000];
 for (const port of commonDevPorts) {
   allowedOrigins.add(`http://127.0.0.1:${port}`);
   allowedOrigins.add(`http://localhost:${port}`);
 }
 for (const origin of ['https://www.mertiloo.com.br', 'https://mertiloo.com.br', 'https://mertiloo-api.onrender.com']) {
   allowedOrigins.add(origin);
 }

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) {
      callback(null, true);
      return;
    }
    callback(new Error('Origem não permitida pelo CORS.'));
  },
  credentials: true,
}));

app.use(express.json());
app.use(morgan('dev'));
app.use((req, _res, next) => {
  logger.info(`${req.method} ${req.path}`);
  next();
});
app.use(globalRateLimiter);
app.get('/', (_req, res) => res.json({ status: 'API rodando', timestamp: new Date().toISOString() }));
app.get('/api/health', (_req, res) => res.json({ status: 'OK', timestamp: new Date().toISOString() }));
app.get('/api/health/email', async (_req, res) => {
  const result = await emailService.diagnose();
  res.status(result.ok ? 200 : 503).json(result);
});
app.get('/api/financas', requireAuth, async (req, res, next) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) return res.status(401).json({ error: 'Invalid session' });
    const data = readUserData(userId);
    if (!Array.isArray(data.importHistory) || !Array.isArray(data.importedTransactions) || !Array.isArray(data.categorias) || !Array.isArray(data.historico)) {
      return res.status(500).json({ error: 'Dados financeiros inválidos' });
    }
    const [contas, categorias, historico, salario, vexpenses] = await Promise.all([
      accountService.getAll(userId),
      categoryService.getAll(userId),
      historyService.getAll(userId),
      salaryService.get(userId),
      vehicleExpenseService.getAll(userId),
    ]);
    const importHistory = data.importHistory.filter((entry: any) => entry?.userId === userId);
    const importedTransactions = data.importedTransactions.filter((entry: any) => entry?.userId === userId);
    const summary = buildFinancialSummary({ ...data, importHistory, importedTransactions }, contas, salario, categorias);
    const gastos: any[] = summary.summary.gastosPorCategoria;
    const gastoById = new Map<string, number>(gastos.map((category: any) => [String(category.id), category.gasto]));
    const realIds = new Set(categorias.map((category: any) => String(category.id)));
    // Categorias reais sempre carregam `gasto` (0 sem despesas); sintéticas só para nomes sem categoria real.
    const categoriasComGasto = [
      ...categorias.map((category: any) => ({ ...category, gasto: gastoById.get(String(category.id)) ?? 0 })),
      ...gastos.filter((category: any) => !realIds.has(String(category.id))),
    ];
    // O histórico mensal gerado pelas importações é gravado no armazenamento JSON do usuário
    // (rebuildImportedMonthHistory); aqui ele é unido ao histórico do SQLite com UMA linha por mês
    // (ver mergeMonthlyHistorySources), sem duplicar nem descartar dados.
    const importedMonthHistory = data.historico
      .filter((entry: any) => entry?.userId === userId && typeof entry?.mes === 'string')
      .map(({ userId: _owner, ...entry }: any) => entry);
    const mergedHistory = mergeMonthlyHistorySources(historico, importedMonthHistory);
    res.json({
      salario,
      contas,
      categorias: categoriasComGasto,
      historico: mergedHistory,
      vexpenses,
      importHistory,
      importedTransactions,
      summary: summary.summary,
    });
  } catch (error) {
    next(error);
  }
});
app.use('/api/financas/importacao', financialImportRouter);
app.use('/api/financas/salario', salaryRouter);
app.use('/api/financas/contas', accountsRouter);
app.use('/api/financas/historico', historyRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/vexpenses/historico', vexpensesRouter);
app.use('/api/irpf', irpfRouter);
app.use('/api/auth', authRouter);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
app.use((_req, res) => res.status(404).json({ error: 'Rota não encontrada.' }));
app.use((error: Error, _req: Request, res: Response, _next: NextFunction) => {
  logger.error('Erro interno:', error);
  res.status(500).json({ error: 'Erro interno do servidor.' });
});
export default app;
