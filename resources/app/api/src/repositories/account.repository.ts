/**
 * Account Repository
 * Persistência de dados de contas usando SQLite
 */

import { getDatabase } from '../database/db.js';
import type { Account } from '../types.js';

function mapRow(row: any): Account {
  return {
    id: row.id,
    nome: row.name,
    valor: row.valor,
    categoria: row.category,
    isFixed: Boolean(row.is_fixed),
    data: row.created_at,
    status: row.status === 'paga' ? 'paga' : 'pendente',
    ...(row.paid_at ? { paidAt: row.paid_at } : {}),
    ...(row.payment_transaction_id ? { paymentTransactionId: row.payment_transaction_id } : {}),
  };
}

export const accountRepository = {
  /**
   * Retorna todas as contas
   */
  getAll(userId?: string): Account[] {
    const db = getDatabase();
    // Strict per-user isolation: if userId provided, return only rows for that user
    const rows = userId
      ? db.prepare('SELECT * FROM accounts WHERE user_id = ? ORDER BY created_at DESC').all(userId)
      : db.prepare('SELECT * FROM accounts WHERE user_id IS NULL ORDER BY created_at DESC').all();

    return rows.map(mapRow);
  },

  /**
   * Retorna uma conta pelo ID
   */
  getById(id: string, userId?: string): Account | undefined {
    const db = getDatabase();
    // Require explicit user match when userId is provided
    const row = userId
      ? db.prepare('SELECT * FROM accounts WHERE id = ? AND user_id = ?').get(id, userId) as any
      : db.prepare('SELECT * FROM accounts WHERE id = ?').get(id) as any;

    if (!row) return undefined;

    return mapRow(row);
  },

  /**
   * Cria uma nova conta (sempre pendente: cadastrar não é pagar)
   */
  create(account: Pick<Account, 'nome' | 'valor' | 'categoria' | 'isFixed'>, userId?: string): Account {
    const db = getDatabase();
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO accounts (id, name, valor, category, is_fixed, created_at, updated_at, user_id, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pendente')`
    ).run(id, account.nome, account.valor, account.categoria, account.isFixed ? 1 : 0, now, now, userId ?? null);

    return {
      id,
      nome: account.nome,
      valor: account.valor,
      categoria: account.categoria,
      isFixed: account.isFixed,
      data: now,
      status: 'pendente',
    };
  },

  /**
   * Atualiza nome, valor, categoria e tipo. O estado de pagamento só muda por markPaid/reopen.
   */
  update(id: string, updates: Partial<Pick<Account, 'nome' | 'valor' | 'categoria' | 'isFixed'>>, userId?: string): Account | null {
    const db = getDatabase();
    const existing = accountRepository.getById(id, userId);
    
    if (!existing) {
      return null;
    }

    const now = new Date().toISOString();
    const updateData = {
      nome: updates.nome ?? existing.nome,
      valor: updates.valor ?? existing.valor,
      categoria: updates.categoria ?? existing.categoria,
      isFixed: updates.isFixed ?? existing.isFixed,
    };

    db.prepare(
      `UPDATE accounts 
       SET name = ?, valor = ?, category = ?, is_fixed = ?, updated_at = ?
       WHERE id = ? AND ${userId ? 'user_id = ?' : 'user_id IS NULL'}`
    ).run(
      updateData.nome,
      updateData.valor,
      updateData.categoria,
      updateData.isFixed ? 1 : 0,
      now,
      ...(userId ? [id, userId] : [id])
    );

    return { ...existing, ...updateData };
  },

  /**
   * Marca a conta como paga de forma condicional (somente se ainda não estiver paga).
   * Retorna false quando nada mudou (inexistente, de outro usuário ou já paga).
   */
  markPaid(id: string, userId: string, paymentTransactionId: string, paidAt: string): boolean {
    const db = getDatabase();
    const result = db
      .prepare(
        `UPDATE accounts SET status = 'paga', paid_at = ?, payment_transaction_id = ?, updated_at = ?
         WHERE id = ? AND user_id = ? AND status <> 'paga'`
      )
      .run(paidAt, paymentTransactionId, new Date().toISOString(), id, userId);
    return (result.changes as number) > 0;
  },

  /**
   * Reabre uma conta paga (usado quando a saída vinculada é excluída).
   */
  reopen(id: string, userId: string): boolean {
    const db = getDatabase();
    const result = db
      .prepare(
        `UPDATE accounts SET status = 'pendente', paid_at = NULL, payment_transaction_id = NULL, updated_at = ?
         WHERE id = ? AND user_id = ? AND status = 'paga'`
      )
      .run(new Date().toISOString(), id, userId);
    return (result.changes as number) > 0;
  },

  /**
   * Deleta uma conta
   */
  delete(id: string, userId?: string): boolean {
    const db = getDatabase();
    if (userId) {
      const result = db.prepare('DELETE FROM accounts WHERE id = ? AND user_id = ?').run(id, userId);
      return (result.changes as number) > 0;
    }
    const result = db.prepare('DELETE FROM accounts WHERE id = ? AND user_id IS NULL').run(id);
    return (result.changes as number) > 0;
  },
};
