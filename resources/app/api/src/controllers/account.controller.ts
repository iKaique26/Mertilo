/**
 * Account Controller
 * Responsável por receber requisições HTTP, validar e chamar o service
 */

import { Request, Response } from 'express';
import { accountService } from '../services/account.service.js';
import { badRequest, notFound } from '../utils/http.js';

export const accountController = {
  /**
   * GET /api/financas/contas
   */
  async getAll(_req: Request, res: Response) {
    try {
      const userId = (_req as any).user?.id;
      const accounts = await accountService.getAll(userId);
      res.json(accounts);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao buscar contas';
      return badRequest(res, message);
    }
  },

  /**
   * GET /api/financas/contas/:id
   */
  async getById(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      const account = await accountService.getById(req.params.id, userId);
      if (!account) {
        return notFound(res, 'Conta não encontrada');
      }
      res.json(account);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao buscar conta';
      return badRequest(res, message);
    }
  },

  /**
   * POST /api/financas/contas
   */
  async create(req: Request, res: Response) {
    try {
      const { nome, valor, categoria, isFixed } = req.body;
      const userId = (req as any).user?.id;
      const account = await accountService.create(nome, valor, categoria, isFixed, userId);
      res.status(201).json(account);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao criar conta';
      return badRequest(res, message);
    }
  },

  /**
   * PUT /api/financas/contas/:id
   */
  async update(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      const updated = await accountService.update(req.params.id, req.body, userId);
      if (!updated) {
        return notFound(res, 'Conta não encontrada');
      }
      res.json(updated);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao atualizar conta';
      return badRequest(res, message);
    }
  },

  /**
   * POST /api/financas/contas/:id/pagar
   * Registra a saída realizada e marca a conta como paga (idempotente).
   */
  async pay(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      const result = await accountService.pay(req.params.id, userId, req.body?.data);
      if (!result) {
        return notFound(res, 'Conta não encontrada');
      }
      res.json({ conta: result.account, movimentacao: result.transaction, jaPaga: result.alreadyPaid });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao pagar conta';
      return badRequest(res, message);
    }
  },

  /**
   * DELETE /api/financas/contas/:id
   */
  async delete(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      const deleted = await accountService.delete(req.params.id, userId);
      if (!deleted) {
        return notFound(res, 'Conta não encontrada');
      }
      res.json({ message: 'Conta deletada com sucesso' });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao deletar conta';
      return badRequest(res, message);
    }
  },
};
