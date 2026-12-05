/**
 * History Service
 * Contém a lógica de negócio para histórico
 */

import { historyRepository } from '../repositories/history.repository.js';
import type { MonthlyHistory } from '../types.js';

const roundMoney = (value: number) => Number(value.toFixed(2));

/**
 * Une o histórico mensal do SQLite (fechamentos registrados pelo usuário) com o histórico gerado
 * pelas importações (JSON). Regra determinística: UMA linha por mês.
 *  - ids repetidos são ignorados;
 *  - se o mês existe nas duas fontes, a linha do SQLite é a base (id, salário e extras preservados)
 *    e os totais realizados vindos da importação (totalContas, rendaTotal, totalExtras, saldoDisponivel)
 *    são somados a ela, sem perder nenhum dos dois dados;
 *  - meses distintos permanecem separados; a ordem final é do mês mais recente ao mais antigo (desempate por id).
 * Função pura: consultas repetidas com as mesmas fontes retornam o mesmo resultado.
 */
export function mergeMonthlyHistorySources(sqliteRows: MonthlyHistory[], importedRows: MonthlyHistory[]): MonthlyHistory[] {
  const result: MonthlyHistory[] = [];
  const byMonth = new Map<string, MonthlyHistory>();
  const seenIds = new Set<string>();

  for (const row of sqliteRows) {
    const copy = { ...row };
    seenIds.add(String(copy.id));
    result.push(copy);
    const month = String(copy.mes ?? '').trim();
    if (month && !byMonth.has(month)) byMonth.set(month, copy);
  }

  for (const row of importedRows) {
    const id = String(row.id);
    if (seenIds.has(id)) continue;
    seenIds.add(id);
    const month = String(row.mes ?? '').trim();
    const target = month ? byMonth.get(month) : undefined;
    if (target) {
      target.totalContas = roundMoney((Number(target.totalContas) || 0) + (Number(row.totalContas) || 0));
      target.rendaTotal = roundMoney((Number(target.rendaTotal) || 0) + (Number(row.rendaTotal) || 0));
      target.totalExtras = roundMoney((Number(target.totalExtras) || 0) + (Number(row.totalExtras) || 0));
      target.saldoDisponivel = roundMoney((Number(target.saldoDisponivel) || 0) + (Number(row.saldoDisponivel) || 0));
      continue;
    }
    const copy = { ...row };
    result.push(copy);
    if (month) byMonth.set(month, copy);
  }

  return result.sort((a, b) => String(b.mes).localeCompare(String(a.mes)) || String(a.id).localeCompare(String(b.id)));
}

export const historyService = {
  /**
   * Retorna todo o histórico
   */
  async getAll(userId?: string): Promise<MonthlyHistory[]> {
    if (!userId) throw new Error('Contexto de usuário obrigatório.');
    return historyRepository.getAll(userId);
  },

  /**
   * Retorna um histórico pelo ID
   */
  async getById(id: string, userId?: string): Promise<MonthlyHistory | undefined> {
    if (!userId) throw new Error('Contexto de usuário obrigatório.');
    return historyRepository.getById(id, userId);
  },

  /**
   * Cria um novo registro de histórico com validação
   */
  async create(history: Omit<MonthlyHistory, 'id' | 'criadoEm'>, userId?: string): Promise<MonthlyHistory> {
    // Validações de negócio
    if (!history.mes || history.mes.trim() === '') {
      throw new Error('Mês é obrigatório');
    }

    if (history.salario < 0) {
      throw new Error('Salário não pode ser negativo');
    }

    return historyRepository.create(history, userId);
  },

  /**
   * Atualiza um registro de histórico
   */
  async update(
    id: string,
    updates: Partial<Omit<MonthlyHistory, 'id' | 'criadoEm'>>,
    userId?: string
  ): Promise<MonthlyHistory | null> {
    if (!userId) throw new Error('Contexto de usuário obrigatório.');
    return historyRepository.update(id, updates, userId);
  },

  /**
   * Deleta um registro de histórico
   */
  async delete(id: string, userId?: string): Promise<boolean> {
    if (!userId) throw new Error('Contexto de usuário obrigatório.');
    return historyRepository.delete(id, userId);
  },
};
