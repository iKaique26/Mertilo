/**
 * Account Service
 * Contém a lógica de negócio para contas
 */

import { accountRepository } from '../repositories/account.repository.js';
import { updateUserData } from '../data/store.js';
import { rebuildImportedMonthHistory } from './csv-import.service.js';
import type { Account, ImportedFinancialTransaction } from '../types.js';

export const PAYMENT_SOURCE = 'conta-paga';

function todayLocalIsoDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function resolvePaymentDate(input: unknown): string {
  if (input === undefined || input === null || input === '') return todayLocalIsoDate();
  const value = String(input).trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const parsed = match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
  if (!match || !parsed || parsed.getFullYear() !== Number(match[1]) || parsed.getMonth() !== Number(match[2]) - 1 || parsed.getDate() !== Number(match[3])) {
    throw new Error('Data de pagamento inválida. Use o formato AAAA-MM-DD');
  }
  return value;
}

export interface AccountPaymentResult {
  account: Account;
  transaction: ImportedFinancialTransaction;
  alreadyPaid: boolean;
}

export const accountService = {
  /**
   * Retorna todas as contas
   */
  async getAll(userId?: string): Promise<Account[]> {
    if (!userId) throw new Error('Contexto de usuário obrigatório.');
    return accountRepository.getAll(userId);
  },

  /**
   * Retorna uma conta pelo ID
   */
  async getById(id: string, userId?: string): Promise<Account | undefined> {
    if (!userId) throw new Error('Contexto de usuário obrigatório.');
    return accountRepository.getById(id, userId);
  },

  /**
   * Cria uma nova conta com validação
   */
  async create(
    nome: string,
    valor: number,
    categoria?: string,
    isFixed?: boolean
  , userId?: string
  ): Promise<Account> {
    if (!userId) throw new Error('Contexto de usuário obrigatório.');
    // Validações de negócio
    if (!nome || nome.trim() === '') {
      throw new Error('Nome da conta é obrigatório');
    }

    if (typeof valor !== 'number' || valor < 0) {
      throw new Error('Valor deve ser um número não-negativo');
    }

    return accountRepository.create({
      nome: nome.trim(),
      valor,
      categoria: categoria || 'Outros',
      isFixed: isFixed ?? true,
    }, userId);
  },

  /**
   * Atualiza uma conta existente
   */
  async update(
    id: string,
    updates: Partial<Pick<Account, 'nome' | 'valor' | 'categoria' | 'isFixed'>>
  , userId?: string
  ): Promise<Account | null> {
    if (!userId) throw new Error('Contexto de usuário obrigatório.');
    // Validações de negócio
    if (updates.nome !== undefined && (!updates.nome || updates.nome.trim() === '')) {
      throw new Error('Nome inválido');
    }

    if (updates.valor !== undefined && (typeof updates.valor !== 'number' || updates.valor < 0)) {
      throw new Error('Valor deve ser um número não-negativo');
    }

    // Conta paga já gerou uma saída realizada: alterar o valor faria a conta divergir do dinheiro que saiu.
    if (updates.valor !== undefined) {
      const current = accountRepository.getById(id, userId);
      if (current?.status === 'paga' && updates.valor !== current.valor) {
        throw new Error('Conta já paga: o valor não pode ser alterado');
      }
    }

    return accountRepository.update(id, {
      nome: updates.nome === undefined ? undefined : updates.nome.trim(),
      valor: updates.valor,
      categoria: updates.categoria,
      isFixed: updates.isFixed,
    }, userId);
  },

  /**
   * Paga uma conta pendente: registra UMA saída realizada (importedTransactions, id determinístico
   * `payment-<id da conta>`) e marca a conta como paga. Idempotente: pagar de novo não duplica a saída.
   * Retorna null quando a conta não existe para o usuário.
   */
  async pay(id: string, userId?: string, paidAtInput?: unknown): Promise<AccountPaymentResult | null> {
    if (!userId) throw new Error('Contexto de usuário obrigatório.');
    const paidAt = resolvePaymentDate(paidAtInput);
    const account = accountRepository.getById(id, userId);
    if (!account) return null;

    const paymentId = `payment-${account.id}`;
    const outcome = updateUserData<{ transaction: ImportedFinancialTransaction; alreadyPaid: boolean }>(userId, (data) => {
      const transactions = Array.isArray(data.importedTransactions) ? data.importedTransactions : [];
      const existing = transactions.find((record) => record.id === paymentId && record.userId === userId);
      if (existing) {
        return { data, result: { transaction: existing, alreadyPaid: true } };
      }
      if (account.status === 'paga') {
        throw new Error('Conta já está paga');
      }

      const now = new Date().toISOString();
      const transaction: ImportedFinancialTransaction = {
        userId,
        id: paymentId,
        date: paidAt,
        description: account.nome,
        normalizedDescription: account.nome,
        originalDescription: account.nome,
        value: Number(account.valor.toFixed(2)),
        type: 'saída',
        category: account.categoria || 'Outros',
        subcategory: 'Conta paga',
        confidence: 1,
        source: PAYMENT_SOURCE,
        status: 'importado',
        accountId: account.id,
        line: 0,
        importSource: PAYMENT_SOURCE,
        importedAt: now,
      };
      data.importedTransactions = [...transactions, transaction];
      rebuildImportedMonthHistory(data, userId);
      // Se a gravação no SQLite falhar, a exceção impede a gravação do JSON (nada é persistido).
      if (!accountRepository.markPaid(account.id, userId, paymentId, paidAt)) {
        throw new Error('Conta já está paga');
      }
      return { data, result: { transaction, alreadyPaid: false } };
    });

    // Reparo idempotente: saída existe mas a conta ficou pendente (falha entre as duas gravações).
    if (outcome.alreadyPaid && account.status !== 'paga') {
      accountRepository.markPaid(account.id, userId, outcome.transaction.id, outcome.transaction.date);
    }
    const updated = accountRepository.getById(account.id, userId) as Account;
    return { account: updated, transaction: outcome.transaction, alreadyPaid: outcome.alreadyPaid };
  },

  /**
   * Deleta uma conta
   */
  async delete(id: string, userId?: string): Promise<boolean> {
    if (!userId) throw new Error('Contexto de usuário obrigatório.');
    return accountRepository.delete(id, userId);
  },
};
