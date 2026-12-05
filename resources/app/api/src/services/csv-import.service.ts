import { randomUUID } from 'node:crypto';
import { readUserData, updateUserData, withStorageLock, writeUserData } from '../data/store.js';
import { detectEncoding, detectHeaderRow, detectDateFormat, parseMonetary } from '../utils/csvDetection.js';
import { exercisesRepository } from '../modules/irpf/repositories/exercise.repository.js';
import { incomeRepository } from '../modules/irpf/repositories/income.repository.js';
import { getDatabase } from '../database/db.js';
import { accountRepository } from '../repositories/account.repository.js';
import type { ImportCompensationRecord } from '../types.js';

export function sanitizeCsvFormula(value: string | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/^[\s\t\r\n]*[=+\-@|%]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

export function exportCsvRow(fields: Array<string | number | null | undefined>): string {
  return fields
    .map((val) => {
      if (typeof val === 'number') {
        return Number.isFinite(val) ? String(val) : '';
      }
      const sanitized = sanitizeCsvFormula(val);
      if (sanitized.includes('"') || sanitized.includes(',') || sanitized.includes(';') || sanitized.includes('\n') || sanitized.includes('\r')) {
        return `"${sanitized.replace(/"/g, '""')}"`;
      }
      return sanitized;
    })
    .join(';');
}

class SqliteSyncError extends Error {
  causeError: unknown;
  createdIncomeIds: string[];
  exerciseIdsCreatedBySync: string[];

  constructor(causeError: unknown, createdIncomeIds: string[], exerciseIdsCreatedBySync: string[]) {
    super(causeError instanceof Error ? causeError.message : String(causeError));
    this.name = 'SqliteSyncError';
    this.causeError = causeError;
    this.createdIncomeIds = createdIncomeIds;
    this.exerciseIdsCreatedBySync = exerciseIdsCreatedBySync;
  }
}

export class IncompleteImportCompensationError extends Error {
  compensationIncomplete = true;
  batchId: string;
  pendingIncomeIds: string[];
  pendingExerciseIds: string[];

  constructor(message: string, batchId: string, pendingIncomeIds: string[], pendingExerciseIds: string[]) {
    super(message);
    this.name = 'IncompleteImportCompensationError';
    this.batchId = batchId;
    this.pendingIncomeIds = pendingIncomeIds;
    this.pendingExerciseIds = pendingExerciseIds;
  }
}

function isIrpfSyncCandidate(record: { type?: string; category?: string; description?: string }): boolean {
  return record?.type === 'entrada' && /sal[aá]rio|holerite|remunera[cç][aã]o/i.test(`${record.category || ''} ${record.description || ''}`);
}

function syncIncomeToIrpf(records: ImportRecord[], userId: string): { createdIncomeIds: string[]; exerciseIdsCreatedBySync: string[] } {
  const createdIncomeIds: string[] = [];
  const exerciseIdsCreatedBySync: string[] = [];
  try {
    for (const record of records.filter((item) => isIrpfSyncCandidate(item))) {
      const year = Number(record.date.slice(0, 4));
      const month = Number(record.date.slice(5, 7));
      if (!year || !month) continue;
      let exercise = exercisesRepository.getByYear(year, userId);
      if (!exercise) {
        try {
          exercise = exercisesRepository.create(year, userId);
          exerciseIdsCreatedBySync.push(exercise.id);
        } catch (error: any) {
          if (error?.code !== 'SQLITE_CONSTRAINT_UNIQUE' && !String(error?.message || '').includes('UNIQUE constraint failed')) throw error;
          exercise = exercisesRepository.getByYear(year, userId);
          if (!exercise) throw error;
        }
      }
      const source = `financial-import:${record.id}`;
      if (incomeRepository.getAll(exercise.id, userId).some((income) => income.source === source)) continue;
      const created = incomeRepository.create(exercise.id, {
        exercise_id: exercise.id,
        income_type: 'salary',
        description: record.description,
        amount: Number(record.value) || 0,
        month,
        source,
        confidence_score: record.confidence || 100,
        is_verified: false,
      });
      createdIncomeIds.push(created.id);
    }
    return { createdIncomeIds, exerciseIdsCreatedBySync };
  } catch (syncError) {
    throw new SqliteSyncError(syncError, createdIncomeIds, exerciseIdsCreatedBySync);
  }
}

function compensateSqliteBatch(
  userId: string,
  incomeIds: string[],
  exerciseIds: string[]
): {
  deletedIncomeIds: string[];
  pendingIncomeIds: string[];
  deletedExerciseIds: string[];
  pendingExerciseIds: string[];
  errors: string[];
} {
  const deletedIncomeIds: string[] = [];
  const pendingIncomeIds: string[] = [];
  const deletedExerciseIds: string[] = [];
  const pendingExerciseIds: string[] = [];
  const errors: string[] = [];

  for (const incomeId of incomeIds) {
    try {
      incomeRepository.delete(incomeId, userId);
      deletedIncomeIds.push(incomeId);
    } catch (err) {
      pendingIncomeIds.push(incomeId);
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }

  for (const exerciseId of exerciseIds) {
    try {
      const remainingIncomes = incomeRepository.getAll(exerciseId, userId);
      if (remainingIncomes.length === 0) {
        exercisesRepository.delete(exerciseId, userId);
        deletedExerciseIds.push(exerciseId);
      } else if (pendingIncomeIds.length > 0) {
        pendingExerciseIds.push(exerciseId);
      }
    } catch (err) {
      pendingExerciseIds.push(exerciseId);
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }

  return {
    deletedIncomeIds,
    pendingIncomeIds,
    deletedExerciseIds,
    pendingExerciseIds,
    errors,
  };
}

export type ImportDirection = 'entrada' | 'saída' | 'transferencia';

export interface ImportColumnMapping {
  date?: string;
  description?: string;
  value?: string;
  debit?: string;
  credit?: string;
  balance?: string;
  transactionId?: string;
  account?: string;
}

export interface ImportRecord {
  userId: string;
  id: string;
  date: string;
  description: string;
  normalizedDescription: string;
  originalDescription: string;
  value: number;
  type: ImportDirection;
  category: string;
  subcategory: string;
  confidence: number;
  account?: string;
  source: string;
  status: 'importado' | 'revisao';
  duplicateHash?: string;
  potentialDuplicate?: boolean;
  manualReview?: boolean;
  transactionId?: string;
  line: number;
  importSource: string;
  importedAt: string;
}

export interface CsvImportPreview {
  headers: string[];
  suggestedMapping: ImportColumnMapping;
  summary: {
    rows: number;
    entries: number;
    exits: number;
    transfers?: number;
    invalid: number;
    duplicates: number;
    toReview: number;
    willImport: number;
  };
  records: ImportRecord[];
  errors: Array<{ line: number; message: string }>
}

const DEFAULT_CATEGORIES = [
  { category: 'Alimentação', subcategory: 'Supermercado', keywords: ['mercado', 'extra', 'carrefour', 'atacadao', 'hiper', 'supermercado', 'safra', 'pao de acucar', 'assai', 'super'] },
  { category: 'Alimentação', subcategory: 'Restaurantes', keywords: ['restaurante', 'burger', 'pizza', 'cafeteria', 'padaria', 'churrasco', 'marmita'] },
  { category: 'Alimentação', subcategory: 'Delivery', keywords: ['ifood', 'delivery', 'rappi', 'uber eats', 'food'] },
  { category: 'Transporte', subcategory: 'Aplicativos', keywords: ['uber', '99', 'cabify', 'aplicativo transporte', 'taxi'] },
  { category: 'Transporte', subcategory: 'Combustível', keywords: ['posto', 'petrobras', 'shell', 'combustivel', 'gasolina', 'diesel'] },
  { category: 'Transporte', subcategory: 'Transporte Público', keywords: ['bilhete unico', 'metro', 'onibus', 'transporte publico'] },
  { category: 'Moradia', subcategory: 'Aluguel', keywords: ['aluguel', 'locacao', 'condominio'] },
  { category: 'Moradia', subcategory: 'Internet', keywords: ['netflix', 'claro', 'tim', 'fibra', 'internet', 'wifi', 'vivo'] },
  { category: 'Moradia', subcategory: 'Água', keywords: ['agua', 'copasa', 'saa'] },
  { category: 'Moradia', subcategory: 'Energia', keywords: ['energia', 'eletricit', 'light', 'eneel'] },
  { category: 'Saúde', subcategory: 'Farmácia', keywords: ['farmacia', 'droga', 'drogaria', 'remedio'] },
  { category: 'Saúde', subcategory: 'Consultas', keywords: ['consulta', 'clinica', 'dentista', 'medico', 'hospital'] },
  { category: 'Compras', subcategory: 'Roupas', keywords: ['roupa', 'loja de roupas', 'zara', 'renner', 'h&m', 'moda'] },
  { category: 'Compras', subcategory: 'Eletrônicos', keywords: ['eletronico', 'smartphone', 'notebook', 'teclado', 'apple', 'casas bahia', 'magalu', 'microcenter'] },
  { category: 'Compras', subcategory: 'Casa', keywords: ['moveis', 'casa', 'utensilios', 'decor', 'loja de casa'] },
  { category: 'Assinaturas e serviços digitais', subcategory: 'Streaming', keywords: ['netflix', 'spotify', 'prime video', 'disney', 'youtube premium', 'streaming', 'playstation plus'] },
  { category: 'Lazer e entretenimento', subcategory: 'Entretenimento', keywords: ['cinema', 'ingresso', 'teatro', 'show', 'bar', 'pub'] },
  { category: 'Educação', subcategory: 'Cursos', keywords: ['curso', 'escola', 'faculdade', 'udemy', 'alura', 'mentoria'] },
  { category: 'Viagens', subcategory: 'Transporte', keywords: ['passagem', 'hotel', 'viagem', 'booking', 'airbnb'] },
  { category: 'Tarifas bancárias e juros', subcategory: 'Bancos', keywords: ['tarifa', 'juros', 'banco', 'financiamento', 'cdb', 'multa'] },
  { category: 'Impostos', subcategory: 'Tributos', keywords: ['imposto', 'iptu', 'ipva', 'taxa', 'tributo'] },
  { category: 'Transferências entre contas próprias', subcategory: 'Transferência', keywords: ['transferencia', 'ted', 'doc', 'pix', 'transfer'] },
  { category: 'Pagamentos de cartão de crédito', subcategory: 'Fatura', keywords: ['cartao', 'fatura', 'pagamento cartao'] },
  { category: 'Salário e outras receitas', subcategory: 'Salário', keywords: ['salario', 'folha', 'remuneracao', 'pagamento'] },
  { category: 'Investimentos e aplicações', subcategory: 'Investimentos', keywords: ['investimento', 'aplicacao', 'cdb', 'tesouro', 'acoes', 'fii'] },
];

function normalizeHeader(label: string): string {
  return (label || '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeDescription(value: string): string {
  return (value || '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function pickNonEmptyValue(...values: Array<string | undefined>): string {
  for (const value of values) {
    if (typeof value === 'string' && value.trim() !== '') return value;
  }
  return '';
}

function parseMoney(raw: string | number | null | undefined): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;

  const value = String(raw).trim();
  if (!value) return null;

  const negative = value.startsWith('-')
    || /\((.*)\)/.test(value)
    || value.toLowerCase().includes('debito')
    || value.toLowerCase().includes('débito')
    || value.toLowerCase().includes('saida')
    || value.toLowerCase().includes('saída');

  const compact = value
    .replace(/[\sR$]/gi, '')
    .replace(/[^0-9,.-]/g, '')
    .trim();

  if (!compact || compact === '-' || compact === '.' || compact === ',') return null;

  const signless = compact.replace(/^[-+]/, '').replace(/[()]/g, '');
  const hasComma = signless.includes(',');
  const hasDot = signless.includes('.');

  let normalized = signless;

  if (hasComma && hasDot) {
    const lastComma = signless.lastIndexOf(',');
    const lastDot = signless.lastIndexOf('.');
    const decimalSeparator = lastComma > lastDot ? ',' : '.';
    const thousandSeparator = decimalSeparator === ',' ? '.' : ',';
    normalized = signless.replace(new RegExp(`\\${thousandSeparator}`, 'g'), '').replace(decimalSeparator, '.');
  } else if (hasComma) {
    const parts = signless.split(',');
    const lastSegment = parts[parts.length - 1] || '';
    if (lastSegment.length <= 2) {
      normalized = parts.slice(0, -1).join('') + '.' + lastSegment;
    } else {
      normalized = parts.join('');
    }
  } else if (hasDot) {
    const parts = signless.split('.');
    const lastSegment = parts[parts.length - 1] || '';
    if (lastSegment.length <= 2) {
      normalized = parts.join('.');
    } else {
      normalized = parts.join('');
    }
  }

  const number = Number(normalized);
  if (!Number.isFinite(number)) return null;
  return negative ? -Math.abs(number) : number;
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return false;
  const probe = new Date(Date.UTC(year, month - 1, day));
  return probe.getUTCFullYear() === year && probe.getUTCMonth() === month - 1 && probe.getUTCDate() === day;
}

function parseDate(value: string): string | null {
  const raw = String(value || '').trim();
  if (!raw) return null;
  const candidates = [
    'DD/MM/YYYY', 'DD/MM/YYYY HH:mm:ss', 'DD/MM/YYYY HH:mm', 'DD/MM/YY', 'YYYY-MM-DD', 'YYYY-MM-DDTHH:mm:ss', 'YYYY/MM/DD',
    'DD-MM-YYYY', 'DD.MM.YYYY', 'MM/DD/YYYY', 'MM-DD-YYYY', 'DD/MM'
  ];
  const normalized = raw.replace(/\s+/g, ' ').trim();

  for (const format of candidates) {
    if (format === 'DD/MM/YYYY' && /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(normalized)) {
      const [d, m, y] = normalized.split('/').map(Number);
      if (isValidCalendarDate(y, m, d)) {
        return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      }
      continue;
    }
    if (format === 'DD/MM/YYYY HH:mm:ss' && /^\d{1,2}\/\d{1,2}\/\d{4}\s\d{1,2}:\d{2}:\d{2}$/.test(normalized)) {
      const [datePart, timePart] = normalized.split(' ');
      const [d, m, y] = datePart.split('/').map(Number);
      if (isValidCalendarDate(y, m, d)) {
        const [hh, mm, ss] = timePart.split(':').map((part) => part.padStart(2, '0'));
        return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}T${hh}:${mm}:${ss}`;
      }
      continue;
    }
    if (format === 'DD/MM/YYYY HH:mm' && /^\d{1,2}\/\d{1,2}\/\d{4}\s\d{1,2}:\d{2}$/.test(normalized)) {
      const [datePart, timePart] = normalized.split(' ');
      const [d, m, y] = datePart.split('/').map(Number);
      if (isValidCalendarDate(y, m, d)) {
        const [hh, mm] = timePart.split(':').map((part) => part.padStart(2, '0'));
        return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}T${hh}:${mm}`;
      }
      continue;
    }
    if (format === 'DD/MM/YY' && /^\d{1,2}\/\d{1,2}\/\d{2}$/.test(normalized)) {
      const [d, m, y] = normalized.split('/').map(Number);
      if (isValidCalendarDate(2000 + y, m, d)) {
        return `20${String(y).padStart(2, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      }
      continue;
    }
    if (format === 'YYYY-MM-DD' && /^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
      const [y, m, d] = normalized.split('-').map(Number);
      if (isValidCalendarDate(y, m, d)) return normalized;
      continue;
    }
    if (format === 'YYYY-MM-DDTHH:mm:ss' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(normalized)) {
      const [y, m, d] = normalized.slice(0, 10).split('-').map(Number);
      if (isValidCalendarDate(y, m, d)) return normalized;
      continue;
    }
    if (format === 'YYYY/MM/DD' && /^\d{4}\/\d{2}\/\d{2}$/.test(normalized)) {
      const [y, m, d] = normalized.split('/').map(Number);
      if (isValidCalendarDate(y, m, d)) {
        return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      }
      continue;
    }
    if (format === 'DD-MM-YYYY' && /^\d{1,2}-\d{1,2}-\d{4}$/.test(normalized)) {
      const [d, m, y] = normalized.split('-').map(Number);
      if (isValidCalendarDate(y, m, d)) {
        return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      }
      continue;
    }
    if (format === 'DD.MM.YYYY' && /^\d{1,2}\.\d{1,2}\.\d{4}$/.test(normalized)) {
      const [d, m, y] = normalized.split('.').map(Number);
      if (isValidCalendarDate(y, m, d)) {
        return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      }
      continue;
    }
    if (format === 'MM/DD/YYYY' && /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(normalized)) {
      const [m, d, y] = normalized.split('/').map(Number);
      if (isValidCalendarDate(y, m, d)) {
        return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      }
      continue;
    }
    if (format === 'MM-DD-YYYY' && /^\d{1,2}-\d{1,2}-\d{4}$/.test(normalized)) {
      const [m, d, y] = normalized.split('-').map(Number);
      if (isValidCalendarDate(y, m, d)) {
        return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      }
      continue;
    }
    if (format === 'DD/MM' && /^\d{1,2}\/\d{1,2}$/.test(normalized)) {
      const [d, m] = normalized.split('/').map(Number);
      const y = new Date().getFullYear();
      if (isValidCalendarDate(y, m, d)) {
        return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      }
      continue;
    }
  }

  const iso = new Date(normalized.replace(' ', 'T'));
  if (!Number.isNaN(iso.getTime())) {
    return iso.toISOString().slice(0, 10);
  }

  return null;
}

function detectDelimiter(content: string): string {
  const sample = content.split(/\r?\n/).slice(0, 20).join('\n');
  const delimiters = [',', ';', '\t'];
  let winner = ';';
  let maxScore = 0;

  for (const delimiter of delimiters) {
    const score = (sample.match(new RegExp(`\\${delimiter}`, 'g')) || []).length;
    if (score > maxScore) {
      maxScore = score;
      winner = delimiter;
    }
  }

  return winner;
}

interface CsvRow { row: string[]; line: number; }

function parseCsvRows(content: string, delimiter: string): CsvRow[] {
  const rows: CsvRow[] = [];
  let row: string[] = [];
  let buffer = '';
  let inQuotes = false;
  let currentLine = 1;
  let rowStartLine = 1;

  for (let i = 0; i < content.length; i += 1) {
    const char = content[i];
    const next = content[i + 1];

    if (char === '"') {
      if (inQuotes && next === '"') {
        buffer += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (char === delimiter && !inQuotes) {
      row.push(buffer);
      buffer = '';
      continue;
    }

    const isLF = char === '\n';
    const isCRLF = char === '\r' && next === '\n';
    const isCR = char === '\r' && next !== '\n';

    if (isLF || isCRLF || isCR) {
      if (isCRLF) i += 1;
      currentLine += 1;
      if (!inQuotes) {
        row.push(buffer);
        if (row.some((value) => value.trim() !== '')) rows.push({ row, line: rowStartLine });
        row = [];
        buffer = '';
        rowStartLine = currentLine;
        continue;
      }
      buffer += char;
      if (isCRLF) buffer += '\n';
      continue;
    }

    buffer += char;
  }

  if (buffer.length > 0 || row.length > 0) {
    row.push(buffer);
    if (row.some((value) => value.trim() !== '')) rows.push({ row, line: rowStartLine });
  }

  return rows;
}

function buildSuggestedMapping(headers: string[]): ImportColumnMapping {
  const normalizedHeaders = headers.map((header) => normalizeHeader(header));

  const map: ImportColumnMapping = {};
  const findHeader = (candidates: string[]) => headers[normalizedHeaders.findIndex((header) => candidates.includes(header))] ?? undefined;

  const dateField = findHeader(['data', 'date', 'lancamento', 'data transacao', 'data ocorrencia', 'dt pagamento', 'dt pgto']);
  const descriptionField = findHeader(['descricao', 'descricao lancamento', 'historico', 'descricao movimento', 'movimento', 'detalhe', 'description', 'details', 'nome', 'transacao']);
  const valueField = findHeader(['valor', 'valor bruto', 'valor final', 'amount', 'valor movimentacao', 'montante', 'total']);
  const debitField = findHeader(['debito', 'débito', 'valor debito', 'debit', 'saidas', 'despesa', 'saida']);
  const creditField = findHeader(['credito', 'crédito', 'valor credito', 'credit', 'entradas', 'receita', 'entrada']);
  const balanceField = findHeader(['saldo', 'saldo final', 'balance']);
  const accountField = findHeader(['conta', 'account', 'banco', 'instituicao', 'cartao']);
  const transactionIdField = findHeader(['id', 'identificador', 'transacao id', 'transaction id', 'codigo', 'numero documento']);

  if (dateField) map.date = dateField;
  if (descriptionField) map.description = descriptionField;
  if (valueField) map.value = valueField;
  if (debitField) map.debit = debitField;
  if (creditField) map.credit = creditField;
  if (balanceField) map.balance = balanceField;
  if (accountField) map.account = accountField;
  if (transactionIdField) map.transactionId = transactionIdField;

  return map;
}

function resolveColumnValue(row: Record<string, string>, columnName?: string): string | undefined {
  if (!columnName) return undefined;
  const matchKey = Object.keys(row).find((key) => normalizeHeader(key) === normalizeHeader(columnName));
  if (!matchKey) return undefined;
  return row[matchKey];
}

function classifyTransaction(description: string, amount: number): { category: string; subcategory: string; confidence: number; status: 'importado' | 'revisao' } {
  const text = normalizeDescription(description);
  let best: { category: string; subcategory: string; confidence: number; status: 'importado' | 'revisao' } = {
    category: 'Não categorizado',
    subcategory: 'Outros',
    confidence: 0.18,
    status: 'revisao',
  };

  for (const rule of DEFAULT_CATEGORIES) {
    const matched = rule.keywords.some((keyword) => text.includes(normalizeDescription(keyword)));
    if (matched) {
      const score = Math.min(0.92, 0.46 + rule.keywords.length * 0.02);
      if (score > best.confidence) {
        best = { category: rule.category, subcategory: rule.subcategory, confidence: score, status: score >= 0.50 ? 'importado' : 'revisao' };
      }
    }
  }

  if (amount > 0 && !text.includes('salario') && !text.includes('remuneracao') && !text.includes('pix') && !text.includes('transferencia')) {
    if (best.category === 'Não categorizado') {
      return { category: 'Outros', subcategory: 'Outros', confidence: 0.2, status: 'revisao' };
    }
  }

  return best;
}

function buildDuplicateHash(record: { date: string; description: string; value: number; account?: string }): string {
  return `${(record.account || 'global')}::${record.date}::${Math.abs(record.value).toFixed(2)}::${normalizeDescription(record.description)}`;
}

function buildDuplicateMatchKey(record: { date: string; description: string; value: number; account?: string }): string {
  const dateDay = String(record.date || '').trim().slice(0, 10);
  return `${dateDay}::${Math.abs(Number(record.value) || 0).toFixed(2)}::${normalizeDescription(record.description)}`;
}

interface ExistingPoolEntry {
  id?: string;
  account?: string;
  type?: string;
  dateRaw: string;
  transactionId?: string;
  consumed: boolean;
  description: string;
  value: number;
}

interface ExistingMatchPool {
  existingIds: Set<string>;
  existingEntries: Map<string, ExistingPoolEntry[]>;
}

function normalizeAccountForMatch(account: unknown): string {
  return account ? String(account).trim().toLowerCase() : '';
}

function buildExistingMatchPool(existingRecords: any[]): ExistingMatchPool {
  const existingIds = new Set<string>();
  const existingEntries = new Map<string, ExistingPoolEntry[]>();

  for (const existingItem of existingRecords) {
    if (!existingItem || typeof existingItem !== 'object') continue;
    if (existingItem.id) existingIds.add(String(existingItem.id));

    const entry: ExistingPoolEntry = {
      id: existingItem.id ? String(existingItem.id) : undefined,
      description: String(existingItem.description || '').trim(),
      value: Number(existingItem.value) || 0,
      dateRaw: String(existingItem.date || '').trim(),
      account: existingItem.account ? String(existingItem.account).trim() : undefined,
      consumed: false,
    };
    // Chave sem conta: a conta só desempata/impede o casamento em claimExistingMatch.
    // Todas as ocorrências são mantidas para que linhas legítimas idênticas (mesmo dia, valor e descrição)
    // sejam consumidas uma a uma na reimportação.
    const key = buildDuplicateMatchKey({ date: entry.dateRaw, description: entry.description, value: entry.value });
    const bucket = existingEntries.get(key);
    if (bucket) bucket.push(entry);
    else existingEntries.set(key, [entry]);
  }

  return { existingIds, existingEntries };
}

/**
 * Casa o candidato com um registro já existente, consumindo-o (cada registro existente casa uma única vez).
 * Regra de conta: contas conhecidas e diferentes nunca casam; se um dos lados não informa conta
 * (ex.: CSV sem coluna de conta reimportado sobre registros que têm conta), o casamento ocorre por data, valor e descrição.
 * Contas idênticas têm prioridade sobre o casamento "sem conta".
 */
function claimExistingMatch(
  pool: ExistingMatchPool,
  candidate: { id?: string; date: string; description: string; value: number; account?: string; type?: string; transactionId?: string },
  options: { checkId?: boolean } = {}
): boolean {
  if (options.checkId && candidate.id && pool.existingIds.has(candidate.id)) {
    return true;
  }

  const bucket = pool.existingEntries.get(buildDuplicateMatchKey(candidate));
  if (!bucket) return false;

  const candidateAccount = normalizeAccountForMatch(candidate.account);
  const available = bucket.filter((entry) => !entry.consumed);
  const match =
    available.find((entry) => normalizeAccountForMatch(entry.account) === candidateAccount) ||
    available.find((entry) => !candidateAccount || !normalizeAccountForMatch(entry.account));

  if (!match) return false;

  match.consumed = true;
  return true;
}

function requireUserId(userId: string | undefined): string {
  if (!userId || !userId.trim()) throw new Error('Contexto de usuário obrigatório.');
  return userId;
}

function getExistingImportedTransactions(userId: string): any[] {
  return readUserData(userId).importedTransactions || [];
}

export function parseCsvPreview(rawCsv: string, options: { userId?: string; fileName?: string; mapping?: Partial<ImportColumnMapping>; existingRecords?: any[] } = {}): CsvImportPreview {
  const userId = requireUserId(options.userId);
  const rawText = String(rawCsv || '');
  if (!rawText.trim()) {
    return {
      headers: [],
      suggestedMapping: {},
      summary: { rows: 0, entries: 0, exits: 0, invalid: 0, duplicates: 0, toReview: 0, willImport: 0 },
      records: [],
      errors: [{ line: 1, message: 'Arquivo CSV vazio.' }],
    };
  }
  const text = rawText.replace(/^\uFEFF/, '').trimEnd();

  const delimiter = detectDelimiter(text);
  const rows = parseCsvRows(text, delimiter);
  const headerIdx = detectHeaderRow(rows.map((r) => r.row));
  if (headerIdx === -1 || rows.length < headerIdx + 2) {
    return {
      headers: [],
      suggestedMapping: {},
      summary: { rows: 0, entries: 0, exits: 0, invalid: 0, duplicates: 0, toReview: 0, willImport: 0 },
      records: [],
      errors: [{ line: 1, message: 'CSV sem cabeçalho ou sem linhas válidas.' }],
    };
  }
  const rawHeaders = rows[headerIdx].row.map((header) => header.trim());
  const headers = rawHeaders.filter((_, index) => index < rawHeaders.length);
  const suggestedMapping = { ...buildSuggestedMapping(headers), ...(options.mapping || {}) };
  const allRecords: ImportRecord[] = [];
  const errors: Array<{ line: number; message: string }> = [];
  const existing = options.existingRecords || getExistingImportedTransactions(userId);
  const existingPool = buildExistingMatchPool(existing);

  for (let i = headerIdx + 1; i < rows.length; i += 1) {
    const { row, line: physicalLine } = rows[i];
    const recordMap: Record<string, string> = {};
    for (let col = 0; col < headers.length; col += 1) {
      recordMap[headers[col]] = row[col] ?? '';
    }

    const dateText = resolveColumnValue(recordMap, suggestedMapping.date) ?? '';
    const descriptionText = (resolveColumnValue(recordMap, suggestedMapping.description) ?? '').trim();
    const rawValueText = resolveColumnValue(recordMap, suggestedMapping.value) ?? '';
    const debitText = resolveColumnValue(recordMap, suggestedMapping.debit) ?? '';
    const creditText = resolveColumnValue(recordMap, suggestedMapping.credit) ?? '';
    const valueText = pickNonEmptyValue(rawValueText, debitText, creditText);
    const parsedDate = parseDate(dateText);
    const value = parseMoney(valueText);
    const normalizedDescription = descriptionText || 'Movimentação sem descrição';

    if (!parsedDate || !normalizedDescription || value === null) {
      errors.push({ line: physicalLine, message: 'Linha inválida: data, descrição ou valor não puderam ser identificados.' });
      continue;
    }

    const hasDebit = !!(debitText || '').trim();
    const hasCredit = !!(creditText || '').trim();

    const numericValue = (() => {
      if (value !== null && hasDebit && !hasCredit) return Math.abs(value) * -1;
      if (value !== null && hasCredit && !hasDebit) return Math.abs(value);
      return value;
    })();

    const type: ImportDirection = numericValue >= 0 ? 'entrada' : 'saída';
    const classification = classifyTransaction(normalizedDescription, numericValue);
    const accountValue = (resolveColumnValue(recordMap, suggestedMapping.account) || '').trim() || undefined;
    const transactionIdValue = (resolveColumnValue(recordMap, suggestedMapping.transactionId) || '').trim() || undefined;
    const hash = buildDuplicateHash({ date: parsedDate, description: normalizedDescription, value: numericValue, account: accountValue });
    const potentialDuplicate = claimExistingMatch(existingPool, {
      date: parsedDate,
      description: normalizedDescription,
      value: numericValue,
      account: accountValue,
      type,
      transactionId: transactionIdValue,
    });

    const record: ImportRecord = {
      userId,
      id: `tx-${randomUUID()}`,
      date: parsedDate,
      description: normalizedDescription,
      normalizedDescription: normalizeDescription(normalizedDescription),
      originalDescription: normalizedDescription,
      value: Number(numericValue.toFixed(2)),
      type,
      category: classification.category,
      subcategory: classification.subcategory,
      confidence: classification.confidence,
      account: accountValue,
      transactionId: transactionIdValue,
      source: options.fileName || 'CSV importado',
      status: classification.status,
      duplicateHash: hash,
      potentialDuplicate,
      manualReview: classification.status === 'revisao' || potentialDuplicate,
      line: physicalLine,
      importSource: 'csv_import',
      importedAt: new Date().toISOString(),
    };

    allRecords.push(record);
  }

  const transferIds = detectOwnTransferIds([...existing, ...allRecords]);
  if (transferIds.size > 0) {
    for (let index = 0; index < allRecords.length; index += 1) {
      if (transferIds.has(allRecords[index].id)) allRecords[index] = asOwnTransfer(allRecords[index]);
    }
  }

  const summary = {
    rows: Math.max(0, rows.length - headerIdx - 1),
    entries: allRecords.filter((record) => record.type === 'entrada').length,
    exits: allRecords.filter((record) => record.type === 'saída').length,
    transfers: allRecords.filter((record) => record.type === 'transferencia').length,
    invalid: errors.length,
    duplicates: allRecords.filter((record) => record.potentialDuplicate).length,
    toReview: allRecords.filter((record) => record.manualReview).length,
    willImport: allRecords.filter((record) => !record.potentialDuplicate && !record.manualReview).length,
  };

  return {
    headers,
    suggestedMapping,
    summary,
    records: allRecords,
    errors,
  };
}

const TRANSFER_CATEGORY = 'Transferências entre contas próprias';
const TRANSFER_WORDING = /\b(transfer\w*|ted|doc|pix)\b/;

/**
 * Identifica transferências entre contas próprias do usuário. Critério conservador (todos obrigatórios):
 * uma única saída e uma única entrada com a mesma data e o mesmo valor absoluto, em contas informadas e
 * DIFERENTES, e ao menos uma das descrições com redação de transferência (transferência/TED/DOC/PIX).
 * Descrição isolada nunca basta; grupos ambíguos (mais de uma saída ou entrada) são ignorados.
 * Retorna os ids das movimentações que devem virar `transferencia`.
 */
function detectOwnTransferIds(
  records: Array<{ id?: string; type?: string; date?: string; value?: number; account?: string; description?: string; potentialDuplicate?: boolean }>
): Set<string> {
  const groups = new Map<string, { outs: typeof records; ins: typeof records }>();
  for (const record of records) {
    if (!record?.id || record.potentialDuplicate) continue;
    // Registros já marcados como transferência (ex.: sinalizados no preview) mantêm a direção pelo sinal do valor.
    const direction = record.type === 'entrada' || record.type === 'saída'
      ? record.type
      : record.type === 'transferencia' ? ((Number(record.value) || 0) < 0 ? 'saída' : 'entrada') : null;
    if (!direction) continue;
    if (!normalizeAccountForMatch(record.account)) continue;
    const amount = Math.abs(Number(record.value) || 0);
    if (!(amount > 0)) continue;
    const key = `${String(record.date || '').trim().slice(0, 10)}|${amount.toFixed(2)}`;
    const group = groups.get(key) || { outs: [], ins: [] };
    (direction === 'saída' ? group.outs : group.ins).push(record);
    groups.set(key, group);
  }

  const flagged = new Set<string>();
  for (const { outs, ins } of groups.values()) {
    if (outs.length !== 1 || ins.length !== 1) continue;
    const [out] = outs;
    const [inc] = ins;
    if (normalizeAccountForMatch(out.account) === normalizeAccountForMatch(inc.account)) continue;
    const wording = TRANSFER_WORDING.test(normalizeDescription(out.description || '')) || TRANSFER_WORDING.test(normalizeDescription(inc.description || ''));
    if (!wording) continue;
    flagged.add(String(out.id));
    flagged.add(String(inc.id));
  }
  return flagged;
}

function asOwnTransfer<T extends { type?: string; category?: string; subcategory?: string; status?: string; confidence?: number; manualReview?: boolean }>(record: T): T {
  return { ...record, type: 'transferencia', category: TRANSFER_CATEGORY, subcategory: 'Transferência', status: 'importado', confidence: 0.95, manualReview: false } as T;
}

function ensureCategory(data: any, categoryName: string, userId: string): void {
  const name = (categoryName || '').trim();
  if (!name) return;

  const existing = (data.categorias || []).find((category: any) =>
    (category?.nome || '').toLowerCase() === name.toLowerCase() &&
    (!category?.userId || category.userId === userId)
  );

  if (existing) return;

  const palette = ['#7C3AED', '#6366F1', '#10B981', '#F59E0B', '#F97316', '#EC4899', '#14B8A6', '#0EA5E9'];
  data.categorias = [
    ...(data.categorias || []),
    {
      id: `cat-${randomUUID()}`,
      userId,
      nome: name,
      cor: palette[(data.categorias || []).length % palette.length],
      percentual: 0.05,
    },
  ];
}

function getMonthKey(date: string): string | null {
  if (!date) return null;

  const normalized = String(date).trim();
  const parsed = new Date(normalized.includes('T') ? normalized : `${normalized}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;

  return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}`;
}

export function rebuildImportedMonthHistory(data: any, userId?: string): void {
  const ownerId = requireUserId(userId);
  const history = Array.isArray(data.historico) ? data.historico : [];
  const existingHistory = history.filter((entry: any) =>
    !String(entry?.id || '').startsWith('monthly-') || entry.userId !== ownerId
  );
  const monthMap = new Map<string, any>();

  for (const record of Array.isArray(data.importedTransactions) ? data.importedTransactions : []) {
    if (record?.userId !== ownerId) continue;
    const monthKey = getMonthKey(record.date);
    if (!monthKey) continue;

    const current = monthMap.get(monthKey) || {
      id: `monthly-${ownerId}-${monthKey}`,
      userId: ownerId,
      mes: monthKey,
      salario: 0,
      totalContas: 0,
      saldoDisponivel: 0,
      distribuicao: [],
      totalExtras: 0,
      rendaTotal: 0,
      extras: [],
      criadoEm: new Date().toISOString(),
    };

    const expenseDelta = record.type === 'saída' ? Math.abs(Number(record.value) || 0) : 0;
    const incomeDelta = record.type === 'entrada' ? Math.abs(Number(record.value) || 0) : 0;

    current.totalContas = Number((Number(current.totalContas || 0) + expenseDelta).toFixed(2));
    current.rendaTotal = Number((Number(current.rendaTotal || 0) + incomeDelta).toFixed(2));
    current.saldoDisponivel = Number((current.rendaTotal - current.totalContas).toFixed(2));
    monthMap.set(monthKey, current);
  }

  data.historico = [...existingHistory, ...Array.from(monthMap.values()).sort((a, b) => a.mes.localeCompare(b.mes))];
}

export function deleteImportedTransaction(userId: string | undefined, transactionId: string): { ok: boolean; removed: boolean; transactionId?: string; reason?: string } {
  const ownerId = requireUserId(userId);
  const preCheck = readUserData(ownerId);
  const preTarget = (Array.isArray(preCheck.importedTransactions) ? preCheck.importedTransactions : []).find(
    (record: any) => record.id === transactionId && record.userId === ownerId
  );

  if (!preTarget) {
    return { ok: false, removed: false, reason: 'Transação não encontrada' };
  }

  const affectedBatchHasSync = (Array.isArray(preCheck.importHistory) ? preCheck.importHistory : []).some(
    (batch: any) =>
      batch.userId === ownerId &&
      Array.isArray(batch.transactions) &&
      batch.transactions.some((tx: any) => tx.id === transactionId) &&
      Array.isArray(batch.syncedIncomeIds) &&
      batch.syncedIncomeIds.length > 0
  );

  if (isIrpfSyncCandidate(preTarget) || affectedBatchHasSync) {
    const linkedIncomes = incomeRepository.findBySources([`financial-import:${transactionId}`], ownerId);
    for (const income of linkedIncomes) {
      incomeRepository.delete(income.id, ownerId);
    }
  }

  const emptiedExercises: string[] = [];
  const res = updateUserData<{ ok: boolean; removed: boolean; transactionId?: string; reason?: string }>(ownerId, (data) => {
    const currentTransactions = Array.isArray(data.importedTransactions) ? data.importedTransactions : [];
    const target = currentTransactions.find((record: any) => record.id === transactionId && record.userId === ownerId);

    if (!target) {
      return { data, result: { ok: false, removed: false, reason: 'Transação não encontrada' } };
    }

    data.importedTransactions = currentTransactions.filter((record: any) => !(record.id === transactionId && record.userId === ownerId));
    data.importHistory = Array.isArray(data.importHistory) ? data.importHistory.map((batch: any) => {
      const nextTransactions = Array.isArray(batch.transactions) ? batch.transactions.filter((record: any) => record.id !== transactionId) : [];
      if (nextTransactions.length === 0 && Array.isArray(batch.createdExerciseIds) && batch.createdExerciseIds.length > 0) {
        emptiedExercises.push(...batch.createdExerciseIds);
      }
      const summary = batch.summary || { total: 0, imported: 0, duplicates: 0, invalid: 0, toReview: 0 };
      return {
        ...batch,
        summary: {
          ...summary,
          total: Math.max(0, nextTransactions.length),
          imported: nextTransactions.filter((record: any) => !record.potentialDuplicate && !record.manualReview).length,
          duplicates: nextTransactions.filter((record: any) => record.potentialDuplicate).length,
          toReview: nextTransactions.filter((record: any) => record.manualReview).length,
        },
        transactions: nextTransactions,
      };
    }) : [];

    rebuildImportedMonthHistory(data, ownerId);
    return { data, result: { ok: true, removed: true, transactionId } };
  });

  if (emptiedExercises.length > 0) {
    for (const exerciseId of Array.from(new Set(emptiedExercises))) {
      try {
        if (incomeRepository.getAll(exerciseId, ownerId).length === 0) {
          exercisesRepository.delete(exerciseId, ownerId);
        }
      } catch { /* ignore best-effort empty exercise cleanup on single tx delete */ }
    }
  }

  if (res.removed && preTarget.accountId) {
    // Saída de pagamento de conta excluída: a conta volta a ser um compromisso pendente
    // (evita uma conta "paga" sem a saída correspondente).
    accountRepository.reopen(String(preTarget.accountId), ownerId);
  }

  return res;
}

export interface ImportedTransactionChanges {
  category?: string;
  description?: string;
}

/**
 * Edita campos descritivos (categoria e descrição) de uma transação importada do próprio usuário.
 * Valor, data, tipo e hash de duplicidade não mudam, portanto saldo, histórico mensal e
 * deduplicação continuam consistentes; o gasto por categoria é recalculado na leitura.
 */
export function updateImportedTransaction(
  userId: string | undefined,
  transactionId: string,
  changes: ImportedTransactionChanges
): { ok: boolean; updated: boolean; transaction?: any; reason?: string } {
  const ownerId = requireUserId(userId);
  const category = typeof changes.category === 'string' ? changes.category.trim() : undefined;
  const description = typeof changes.description === 'string' ? changes.description.trim() : undefined;

  return updateUserData<{ ok: boolean; updated: boolean; transaction?: any; reason?: string }>(ownerId, (data) => {
    const current = Array.isArray(data.importedTransactions) ? data.importedTransactions : [];
    const index = current.findIndex((record: any) => record.id === transactionId && record.userId === ownerId);
    if (index === -1) {
      return { data, result: { ok: false, updated: false, reason: 'Transação não encontrada' } };
    }

    const previous = current[index] as any;
    const categoryChanged = category !== undefined && category !== previous.category;
    const patch: Record<string, unknown> = {};
    if (category !== undefined) patch.category = category;
    if (categoryChanged) patch.subcategory = 'Manual';
    if (description !== undefined) patch.description = description;
    const updated = { ...previous, ...patch };

    data.importedTransactions = current.map((record: any, position: number) => (position === index ? updated : record));
    data.importHistory = (Array.isArray(data.importHistory) ? data.importHistory : []).map((batch: any) => ({
      ...batch,
      transactions: Array.isArray(batch.transactions)
        ? batch.transactions.map((record: any) => (record.id === transactionId && record.userId === ownerId ? { ...record, ...patch } : record))
        : batch.transactions,
    }));
    if (categoryChanged) ensureCategory(data, category as string, ownerId);

    return { data, result: { ok: true, updated: true, transaction: updated } };
  });
}

export function getPendingImportCompensations(userId: string | undefined): ImportCompensationRecord[] {
  const ownerId = requireUserId(userId);
  const data = readUserData(ownerId);
  return (Array.isArray(data.pendingCompensations) ? data.pendingCompensations : []).filter(
    (entry) => entry.userId === ownerId
  );
}

export interface CompensationRecoveryResult {
  ok: boolean;
  recoveredBatches: string[];
  failedBatches: Array<{
    batchId: string;
    pendingIncomeIds: string[];
    pendingExerciseIds: string[];
    errors: string[];
  }>;
  remaining: number;
}

export function recoverPendingImportCompensations(userId: string | undefined, batchId?: string): CompensationRecoveryResult {
  const ownerId = requireUserId(userId);
  const initialData = readUserData(ownerId);
  const targets = (Array.isArray(initialData.pendingCompensations) ? initialData.pendingCompensations : []).filter(
    (entry) => entry.userId === ownerId && (!batchId || entry.batchId === batchId)
  );

  if (targets.length === 0) {
    const remainingAll = (Array.isArray(initialData.pendingCompensations) ? initialData.pendingCompensations : []).length;
    return { ok: true, recoveredBatches: [], failedBatches: [], remaining: remainingAll };
  }

  const recoveredBatches: string[] = [];
  const failedBatches: CompensationRecoveryResult['failedBatches'] = [];

  for (const target of targets) {
    const result = compensateSqliteBatch(ownerId, target.pendingIncomeIds, target.pendingExerciseIds);
    const stillPending = result.pendingIncomeIds.length > 0 || result.pendingExerciseIds.length > 0;
    const now = new Date().toISOString();

    updateUserData(ownerId, (latest) => {
      const currentPending = Array.isArray(latest.pendingCompensations) ? latest.pendingCompensations : [];
      if (!stillPending) {
        const txIdSet = new Set(target.transactionIds);
        latest.importHistory = (Array.isArray(latest.importHistory) ? latest.importHistory : []).filter(
          (batch: any) => batch.id !== target.batchId
        );
        latest.importedTransactions = (Array.isArray(latest.importedTransactions) ? latest.importedTransactions : []).filter(
          (tx: any) => !(txIdSet.has(tx.id) && tx.userId === ownerId)
        );
        latest.pendingCompensations = currentPending.filter((entry) => entry.batchId !== target.batchId);
        rebuildImportedMonthHistory(latest, ownerId);
      } else {
        latest.pendingCompensations = currentPending.map((entry) =>
          entry.batchId === target.batchId
            ? {
              ...entry,
              pendingIncomeIds: result.pendingIncomeIds,
              pendingExerciseIds: result.pendingExerciseIds,
              attempts: entry.attempts + 1,
              lastError: result.errors.join('; ') || entry.lastError,
              updatedAt: now,
            }
            : entry
        );
      }
      return { data: latest, result: true };
    });

    if (!stillPending) {
      recoveredBatches.push(target.batchId);
    } else {
      failedBatches.push({
        batchId: target.batchId,
        pendingIncomeIds: result.pendingIncomeIds,
        pendingExerciseIds: result.pendingExerciseIds,
        errors: result.errors,
      });
    }
  }

  const remaining = getPendingImportCompensations(ownerId).length;
  return {
    ok: failedBatches.length === 0,
    recoveredBatches,
    failedBatches,
    remaining,
  };
}

export function undoCsvImport(userId: string | undefined, importId: string): { ok: boolean; revertedCount: number; importId?: string; reason?: string } {
  const ownerId = requireUserId(userId);
  const pendingForBatch = getPendingImportCompensations(ownerId).find((entry) => entry.batchId === importId);
  if (pendingForBatch) {
    const recovery = recoverPendingImportCompensations(ownerId, importId);
    if (!recovery.ok) {
      return {
        ok: false,
        revertedCount: 0,
        importId,
        reason: 'Compensação SQLite pendente não pôde ser concluída.',
      };
    }
    return { ok: true, revertedCount: pendingForBatch.transactionIds.length, importId };
  }

  const snapshot = readUserData(ownerId);
  const currentImports = Array.isArray(snapshot.importHistory) ? snapshot.importHistory : [];
  const batchSnapshot = currentImports.find((entry: any) => entry.id === importId && entry.userId === ownerId);

  if (!batchSnapshot) {
    return { ok: false, revertedCount: 0, reason: 'Importação não encontrada' };
  }

  const batchTransactions = Array.isArray(batchSnapshot.transactions) ? batchSnapshot.transactions : [];
  const removedIds = batchTransactions.map((record: any) => String(record.id)).filter(Boolean);
  const hasSyncCandidates =
    batchTransactions.some((record: any) => isIrpfSyncCandidate(record)) ||
    (Array.isArray(batchSnapshot.syncedIncomeIds) && batchSnapshot.syncedIncomeIds.length > 0) ||
    (Array.isArray(batchSnapshot.createdExerciseIds) && batchSnapshot.createdExerciseIds.length > 0);

  if (hasSyncCandidates) {
    const sources = removedIds.map((id) => `financial-import:${id}`);
    const bySourceIds = sources.length > 0 ? incomeRepository.findBySources(sources, ownerId).map((inc) => inc.id) : [];
    const recordedIncomeIds = Array.isArray(batchSnapshot.syncedIncomeIds) ? batchSnapshot.syncedIncomeIds : [];
    const incomeIdsToDelete = Array.from(new Set([...bySourceIds, ...recordedIncomeIds]));
    const exerciseIdsToCheck = Array.isArray(batchSnapshot.createdExerciseIds) ? batchSnapshot.createdExerciseIds : [];

    if (incomeIdsToDelete.length > 0 || exerciseIdsToCheck.length > 0) {
      const compensation = compensateSqliteBatch(ownerId, incomeIdsToDelete, exerciseIdsToCheck);
      const stillPending = compensation.pendingIncomeIds.length > 0 || compensation.pendingExerciseIds.length > 0;
      if (stillPending) {
        const now = new Date().toISOString();
        const removedIdSet = new Set(removedIds);
        const errorDetail = compensation.errors.join('; ') || 'Falha parcial durante exclusão no SQLite.';
        updateUserData(ownerId, (data) => {
          data.importHistory = (Array.isArray(data.importHistory) ? data.importHistory : []).map((entry: any) =>
            entry.id === importId ? { ...entry, compensationStatus: 'incomplete' } : entry
          );
          data.importedTransactions = (Array.isArray(data.importedTransactions) ? data.importedTransactions : []).filter(
            (record: any) => !(removedIdSet.has(record.id) && record.userId === ownerId)
          );
          const existingPending = Array.isArray(data.pendingCompensations) ? data.pendingCompensations : [];
          data.pendingCompensations = [
            ...existingPending.filter((entry) => entry.batchId !== importId),
            {
              batchId: importId,
              userId: ownerId,
              status: 'compensation_incomplete',
              pendingIncomeIds: compensation.pendingIncomeIds,
              pendingExerciseIds: compensation.pendingExerciseIds,
              transactionIds: removedIds,
              attempts: 1,
              lastError: errorDetail,
              createdAt: now,
              updatedAt: now,
            },
          ];
          rebuildImportedMonthHistory(data, ownerId);
          return { data, result: true };
        });

        return {
          ok: false,
          revertedCount: 0,
          importId,
          reason: 'Compensação SQLite pendente não pôde ser concluída.',
        };
      }
    }
  }

  return updateUserData<{ ok: boolean; revertedCount: number; importId?: string; reason?: string }>(ownerId, (data) => {
    const imports = Array.isArray(data.importHistory) ? data.importHistory : [];
    const batch = imports.find((entry: any) => entry.id === importId && entry.userId === ownerId);

    if (!batch) {
      return { data, result: { ok: false, revertedCount: 0, reason: 'Importação não encontrada' } };
    }

    const removedIdSet = new Set((Array.isArray(batch.transactions) ? batch.transactions : []).map((record: any) => record.id));
    data.importHistory = imports.filter((entry: any) => !(entry.id === importId && entry.userId === ownerId));
    data.importedTransactions = Array.isArray(data.importedTransactions)
      ? data.importedTransactions.filter((record: any) => !(removedIdSet.has(record.id) && record.userId === ownerId))
      : [];

    rebuildImportedMonthHistory(data, ownerId);
    return { data, result: { ok: true, revertedCount: removedIdSet.size, importId } };
  });
}

export function confirmCsvImport(payload: { userId?: string; records: ImportRecord[]; fileName?: string }): {
  ok: boolean;
  importedCount: number;
  historyId: string;
  duplicate?: boolean;
  summary: { total: number; imported: number; duplicates: number; invalid: number; toReview: number };
} {
  const ownerId = requireUserId(payload.userId);
  const records = Array.isArray(payload.records) ? payload.records : [];
  const explicitDuplicateCount = records.filter((record) => record.potentialDuplicate).length;
  const toReviewCount = records.filter((record) => record.manualReview).length;
  const validRecords = records.filter((record) => !record.potentialDuplicate && !record.manualReview && !!record.date && Number.isFinite(record.value));

  const importBatchId = `import-${randomUUID()}`;
  const importedAtNow = new Date().toISOString();

  // 1. Gravação protegida com lock transacional e deduplicação atômica no JSON
  const jsonStage = updateUserData<{
    skippedAllDuplicates: boolean;
    existingBatchId: string;
    newTransactions: ImportRecord[];
    importBatch: any;
  }>(ownerId, (data) => {
    const existingImports = Array.isArray(data.importHistory) ? data.importHistory : [];
    const existingTransactions = Array.isArray(data.importedTransactions) ? data.importedTransactions : [];
    const existingPool = buildExistingMatchPool(existingTransactions);
    const seenBatchIds = new Set<string>();

    const dedupedRecords: ImportRecord[] = [];
    let duplicatesSkipped = 0;

    for (const record of validRecords) {
      const candidateId = record.id ? String(record.id) : `tx-${randomUUID()}`;
      if (seenBatchIds.has(candidateId)) {
        duplicatesSkipped += 1;
        continue;
      }

      const candidateNormalized = {
        ...record,
        id: candidateId,
        userId: ownerId,
        description: String(record.description || '').trim() || 'Movimentação sem descrição',
        value: Number(Number(record.value).toFixed(2)),
        account: record.account ? String(record.account).trim() : undefined,
        transactionId: record.transactionId ? String(record.transactionId).trim() : undefined,
      };

      if (claimExistingMatch(existingPool, candidateNormalized, { checkId: true })) {
        duplicatesSkipped += 1;
        continue;
      }

      seenBatchIds.add(candidateId);
      dedupedRecords.push({
        ...candidateNormalized,
        duplicateHash: candidateNormalized.duplicateHash || buildDuplicateHash(candidateNormalized as any),
      });
    }

    if (records.length > 0 && dedupedRecords.length === 0 && duplicatesSkipped > 0) {
      const incomingIdSet = new Set(validRecords.map((r) => String(r.id || '')));
      const matchingBatch = existingImports.find(
        (batch: any) =>
          batch.userId === ownerId &&
          Array.isArray(batch.transactions) &&
          batch.transactions.some((tx: any) => incomingIdSet.has(String(tx.id || '')))
      );
      return {
        data,
        result: {
          skippedAllDuplicates: true,
          existingBatchId: matchingBatch?.id || '',
          newTransactions: [],
          importBatch: {
            summary: {
              total: records.length,
              imported: 0,
              duplicates: explicitDuplicateCount + duplicatesSkipped,
              invalid: 0,
              toReview: toReviewCount,
            },
          },
        },
      };
    }

    // Transferências entre contas próprias: o pareamento considera também o que já foi importado
    // (ex.: um CSV por banco). Ambos os lados passam a `transferencia` (neutras no saldo e nos totais).
    const ownedExisting = existingTransactions.filter((record: any) => record?.userId === ownerId);
    const transferIds = detectOwnTransferIds([...ownedExisting, ...dedupedRecords]);
    const flipIfTransfer = (record: any) =>
      record?.userId === ownerId && transferIds.has(String(record.id)) ? asOwnTransfer(record) : record;
    let nextExistingTransactions = existingTransactions;
    let nextExistingImports = existingImports;
    if (transferIds.size > 0) {
      for (let index = 0; index < dedupedRecords.length; index += 1) {
        dedupedRecords[index] = flipIfTransfer(dedupedRecords[index]);
      }
      nextExistingTransactions = existingTransactions.map(flipIfTransfer);
      nextExistingImports = existingImports.map((batch: any) =>
        batch.userId === ownerId && Array.isArray(batch.transactions)
          ? { ...batch, transactions: batch.transactions.map(flipIfTransfer) }
          : batch
      );
    }

    for (const record of dedupedRecords) {
      ensureCategory(data, record.category, ownerId);
    }

    const importBatch = {
      userId: ownerId,
      id: importBatchId,
      fileName: payload.fileName || 'importacao.csv',
      importedAt: importedAtNow,
      summary: {
        total: records.length,
        imported: dedupedRecords.length,
        duplicates: explicitDuplicateCount + duplicatesSkipped,
        invalid: 0,
        toReview: toReviewCount,
      },
      transactions: dedupedRecords,
    };

    data.importHistory = [importBatch, ...nextExistingImports];
    data.importedTransactions = [...nextExistingTransactions, ...dedupedRecords];
    rebuildImportedMonthHistory(data, ownerId);
    return {
      data,
      result: {
        skippedAllDuplicates: false,
        existingBatchId: '',
        newTransactions: dedupedRecords,
        importBatch,
      },
    };
  });

  if (jsonStage.skippedAllDuplicates) {
    return {
      ok: true,
      importedCount: 0,
      historyId: jsonStage.existingBatchId,
      duplicate: true,
      summary: jsonStage.importBatch.summary,
    };
  }

  const newTransactions = jsonStage.newTransactions;
  const newTransactionIds = new Set(newTransactions.map((tx) => tx.id));
  if (newTransactions.length === 0) {
    return {
      ok: true,
      importedCount: 0,
      historyId: jsonStage.importBatch.id,
      summary: jsonStage.importBatch.summary,
    };
  }

  // 2. Sincronização SQLite com compensação cirúrgica e registro de estado caso falhe parcialmente
  let createdIncomeIds: string[] = [];
  let createdExerciseIds: string[] = [];
  try {
    const syncResult = syncIncomeToIrpf(newTransactions, ownerId);
    createdIncomeIds = syncResult.createdIncomeIds;
    createdExerciseIds = syncResult.exerciseIdsCreatedBySync;

    if (createdIncomeIds.length > 0 || createdExerciseIds.length > 0) {
      updateUserData(ownerId, (data) => {
        data.importHistory = (Array.isArray(data.importHistory) ? data.importHistory : []).map((batch: any) =>
          batch.id === importBatchId
            ? {
              ...batch,
              ...(createdIncomeIds.length > 0 ? { syncedIncomeIds: createdIncomeIds } : {}),
              ...(createdExerciseIds.length > 0 ? { createdExerciseIds: createdExerciseIds } : {}),
            }
            : batch
        );
        return { data, result: true };
      });
    }
  } catch (error) {
    if (error instanceof SqliteSyncError) {
      createdIncomeIds = error.createdIncomeIds;
      createdExerciseIds = error.exerciseIdsCreatedBySync;
    }

    const compensation = compensateSqliteBatch(ownerId, createdIncomeIds, createdExerciseIds);
    const hasPendingCompensation = compensation.pendingIncomeIds.length > 0 || compensation.pendingExerciseIds.length > 0;
    const rootCause = error instanceof SqliteSyncError ? error.causeError : error;

    if (!hasPendingCompensation) {
      updateUserData(ownerId, (data) => {
        data.importHistory = (Array.isArray(data.importHistory) ? data.importHistory : []).filter((batch: any) => batch.id !== importBatchId);
        data.importedTransactions = (Array.isArray(data.importedTransactions) ? data.importedTransactions : []).filter((tx: any) => !newTransactionIds.has(tx.id));
        if (Array.isArray(data.pendingCompensations)) {
          data.pendingCompensations = data.pendingCompensations.filter((entry) => entry.batchId !== importBatchId);
        }
        rebuildImportedMonthHistory(data, ownerId);
        return { data, result: true };
      });
      throw rootCause;
    }

    const now = new Date().toISOString();
    const rootMessage = rootCause instanceof Error ? rootCause.message : String(rootCause);
    const errorDetail = compensation.errors.join('; ') || rootMessage;

    updateUserData(ownerId, (data) => {
      const existingImports = Array.isArray(data.importHistory) ? data.importHistory : [];
      data.importHistory = existingImports.map((batch: any) =>
        batch.id === importBatchId ? { ...batch, compensationStatus: 'incomplete' } : batch
      );
      data.importedTransactions = (Array.isArray(data.importedTransactions) ? data.importedTransactions : []).filter(
        (tx: any) => !newTransactionIds.has(tx.id)
      );
      const existingPending = Array.isArray(data.pendingCompensations) ? data.pendingCompensations : [];
      data.pendingCompensations = [
        ...existingPending.filter((entry) => entry.batchId !== importBatchId),
        {
          batchId: importBatchId,
          userId: ownerId,
          status: 'compensation_incomplete',
          pendingIncomeIds: compensation.pendingIncomeIds,
          pendingExerciseIds: compensation.pendingExerciseIds,
          transactionIds: Array.from(newTransactionIds),
          attempts: 1,
          lastError: errorDetail,
          createdAt: now,
          updatedAt: now,
        },
      ];
      rebuildImportedMonthHistory(data, ownerId);
      return { data, result: true };
    });

    throw new IncompleteImportCompensationError(
      `${rootMessage} [compensação SQLite incompleta: lote ${importBatchId}; ${errorDetail}]`,
      importBatchId,
      compensation.pendingIncomeIds,
      compensation.pendingExerciseIds
    );
  }

  return {
    ok: true,
    importedCount: newTransactions.length,
    historyId: jsonStage.importBatch.id,
    summary: jsonStage.importBatch.summary,
  };
}
