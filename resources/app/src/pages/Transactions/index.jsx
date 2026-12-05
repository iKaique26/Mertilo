/**
 * Página Transactions - Movimentações financeiras
 *
 * Lista as transações persistidas do usuário (`state.importedTransactions`, vindas de
 * GET /api/financas). Antes esta página iterava `state.history` (agregados mensais),
 * por isso nunca exibia os lançamentos individuais.
 *
 * Operações disponíveis: buscar, filtrar por tipo e categoria, editar (descrição e
 * categoria) e excluir. Não existe endpoint de criação manual: as transações entram
 * pela Importação financeira (CSV).
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useFinancial } from '../../hooks/useFinancial';
import { ErrorState, EmptyState, SkeletonRow } from '../../components/common';
import { FormModal } from '../../components/common/FormModal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { financialService } from '../../services/api/financial';
import { financialImportService } from '../../services/api/importacao';
import { AlertCircle, Edit2, FileSpreadsheet, Search, Trash2, X } from 'lucide-react';
import './transactions.css';

const formatCurrency = (value) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value) || 0);

// Datas chegam como YYYY-MM-DD; formatadas por texto para não sofrer deslocamento de fuso.
const formatDate = (value) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value ?? ''));
  return match ? `${match[3]}/${match[2]}/${match[1]}` : String(value ?? '') || 'Sem data';
};

const TYPE_LABELS = { entrada: 'Entrada', 'saída': 'Saída', transferencia: 'Transferência' };
const FILTER_TO_TYPE = { income: 'entrada', expense: 'saída', transfer: 'transferencia' };

const readError = (error, fallback) => {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  return raw.replace(/^Erro na requisição:\s*/i, '').trim() || fallback;
};

const compareTransactions = (a, b) =>
  String(b.date ?? '').localeCompare(String(a.date ?? '')) ||
  String(b.importedAt ?? '').localeCompare(String(a.importedAt ?? '')) ||
  (Number(a.line) || 0) - (Number(b.line) || 0);

export function Transactions() {
  const { state, dispatch } = useFinancial();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');

  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ description: '', category: '' });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const transactions = useMemo(
    () => [...(state.importedTransactions || [])].sort(compareTransactions),
    [state.importedTransactions]
  );

  const categoryOptions = useMemo(
    () =>
      Array.from(
        new Set([
          ...transactions.map((tx) => tx.category).filter(Boolean),
          ...(state.categories || []).map((category) => category.nome).filter(Boolean),
        ])
      ).sort((a, b) => a.localeCompare(b, 'pt-BR')),
    [transactions, state.categories]
  );

  const filtered = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return transactions.filter((tx) => {
      const matchSearch =
        term === '' ||
        [tx.description, tx.category, tx.account, tx.date, formatDate(tx.date)]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(term);
      const matchType = filterType === 'all' || tx.type === FILTER_TO_TYPE[filterType];
      const matchCategory = filterCategory === 'all' || tx.category === filterCategory;
      return matchSearch && matchType && matchCategory;
    });
  }, [transactions, searchTerm, filterType, filterCategory]);

  const hasActiveFilters = searchTerm.trim() !== '' || filterType !== 'all' || filterCategory !== 'all';

  function clearFilters() {
    setSearchTerm('');
    setFilterType('all');
    setFilterCategory('all');
  }

  async function refreshFromServer() {
    const refreshed = await financialService.getAllFinancialData();
    dispatch({ type: 'SET_DATA', payload: refreshed });
  }

  function openEdit(tx) {
    setEditing(tx);
    setForm({ description: tx.description ?? '', category: tx.category ?? '' });
    setFormError('');
  }

  function closeEdit() {
    if (saving) return;
    setEditing(null);
    setFormError('');
  }

  async function handleSave() {
    if (!editing || saving) return;
    const description = form.description.trim();
    const category = form.category.trim();
    if (!description) return setFormError('Informe a descrição da transação.');
    if (description.length > 200) return setFormError('Use no máximo 200 caracteres na descrição.');
    if (!category) return setFormError('Informe a categoria.');
    if (category.length > 80) return setFormError('Use no máximo 80 caracteres na categoria.');

    const changes = {};
    if (description !== editing.description) changes.description = description;
    if (category !== editing.category) changes.category = category;
    if (Object.keys(changes).length === 0) {
      setEditing(null);
      return;
    }

    setSaving(true);
    setFormError('');
    try {
      await financialImportService.updateImportedTransaction(editing.id, changes);
      await refreshFromServer();
      showToast('Transação atualizada com sucesso.');
      setEditing(null);
    } catch (error) {
      setFormError(readError(error, 'Não foi possível atualizar a transação.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleting || deleteBusy) return;
    setDeleteBusy(true);
    try {
      await financialImportService.deleteImportedTransaction(deleting.id);
      await refreshFromServer();
      showToast('Transação excluída.');
    } catch (error) {
      showToast(readError(error, 'Não foi possível excluir a transação.'), 'error');
    } finally {
      setDeleting(null);
      setDeleteBusy(false);
    }
  }

  if (state.loading) {
    return (
      <div className="panel">
        <SkeletonRow columns={4} />
      </div>
    );
  }

  if (state.error) {
    return <ErrorState error={state.error} />;
  }

  return (
    <>
      <div style={{ marginBottom: '2rem' }}>
        <p className="eyebrow">Movimentações</p>
        <h1>Transações</h1>
        <p style={{ color: 'var(--color-text-secondary)', marginTop: '0.5rem' }}>
          Acompanhe cada lançamento importado das suas contas
        </p>
      </div>

      <div className="tx-filters">
        <div className="tx-search">
          <input
            type="text"
            placeholder="Buscar por descrição, categoria, conta ou data..."
            aria-label="Buscar transações"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input"
            style={{ paddingLeft: '36px' }}
          />
          <Search
            size={18}
            strokeWidth={2}
            style={{
              position: 'absolute',
              left: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--color-text-secondary)',
              pointerEvents: 'none',
            }}
          />
        </div>

        <label className="tx-filter">
          <span>Tipo</span>
          <select
            aria-label="Filtrar por tipo de movimentação"
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="input"
          >
            <option value="all">Todos</option>
            <option value="income">Entradas</option>
            <option value="expense">Saídas</option>
            <option value="transfer">Transferências</option>
          </select>
        </label>

        <label className="tx-filter">
          <span>Categoria</span>
          <select
            aria-label="Filtrar por categoria"
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="input"
          >
            <option value="all">Todas</option>
            {categoryOptions.map((nome) => (
              <option key={nome} value={nome}>
                {nome}
              </option>
            ))}
          </select>
        </label>

        {hasActiveFilters && (
          <button className="btn btn-secondary btn-md" type="button" onClick={clearFilters}>
            <X size={18} strokeWidth={2} />
            Limpar filtros
          </button>
        )}
      </div>

      <section className="panel">
        <div className="panel-header">
          <h3>Registros de transações</h3>
          <span>
            {filtered.length} {filtered.length === 1 ? 'item' : 'itens'}
            {hasActiveFilters && transactions.length !== filtered.length ? ` de ${transactions.length}` : ''}
          </span>
        </div>

        {filtered.length > 0 ? (
          <div className="history-list" data-testid="transactions-list">
            {filtered.map((tx) => {
              const amount = Math.abs(Number(tx.value) || 0);
              const tone = tx.type === 'entrada' ? 'positive' : tx.type === 'saída' ? 'negative' : '';
              const sign = tx.type === 'entrada' ? '+' : tx.type === 'saída' ? '−' : '';
              return (
                <div key={tx.id} className="tx-row">
                  <div className="tx-main">
                    <strong className="tx-description">{tx.description || 'Sem descrição'}</strong>
                    <small className="tx-meta">
                      {formatDate(tx.date)} · {tx.category || 'Sem categoria'}
                      {tx.account ? ` · ${tx.account}` : ''}
                    </small>
                  </div>
                  <div className="tx-side">
                    <span className={`pill ${tx.type === 'entrada' ? 'active' : ''}`}>
                      {TYPE_LABELS[tx.type] || tx.type}
                    </span>
                    <strong className={`tx-amount ${tone}`}>
                      {sign}
                      {formatCurrency(amount)}
                    </strong>
                    <div className="tx-actions">
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        title="Editar transação"
                        aria-label={`Editar transação ${tx.description}`}
                        onClick={() => openEdit(tx)}
                      >
                        <Edit2 size={16} strokeWidth={2} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        title="Excluir transação"
                        aria-label={`Excluir transação ${tx.description}`}
                        onClick={() => setDeleting(tx)}
                        disabled={deleteBusy}
                      >
                        <Trash2 size={16} strokeWidth={2} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : transactions.length > 0 ? (
          <EmptyState
            icon={Search}
            title="Nenhuma transação corresponde aos filtros"
            message="Ajuste a busca ou limpe os filtros para ver todas as transações"
            action={
              <button className="btn btn-secondary" type="button" onClick={clearFilters}>
                Limpar filtros
              </button>
            }
          />
        ) : (
          <EmptyState
            icon={FileSpreadsheet}
            title="Nenhuma transação encontrada"
            message="Importe um extrato CSV na Importação financeira para ver suas movimentações aqui"
          />
        )}
      </section>

      <FormModal
        isOpen={Boolean(editing)}
        title="Editar transação"
        description="Ajuste a descrição e a categoria. Valor, data e tipo não são alterados."
        onClose={closeEdit}
        onSubmit={handleSave}
        submitLabel="Salvar alterações"
        saving={saving}
        error={formError}
      >
        <div className="form-field">
          <label className="form-label" htmlFor="tx-description">
            Descrição
          </label>
          <input
            id="tx-description"
            className="form-control"
            type="text"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            maxLength={200}
          />
        </div>
        <div className="form-field">
          <label className="form-label" htmlFor="tx-category">
            Categoria
          </label>
          <input
            id="tx-category"
            className="form-control"
            type="text"
            list="tx-category-options"
            value={form.category}
            onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
            maxLength={80}
          />
          <datalist id="tx-category-options">
            {categoryOptions.map((nome) => (
              <option key={nome} value={nome} />
            ))}
          </datalist>
        </div>
      </FormModal>

      <ConfirmDialog
        isOpen={Boolean(deleting)}
        title="Excluir transação"
        message={
          <>
            Tem certeza que deseja excluir <strong>{deleting?.description}</strong> no valor de{' '}
            <strong>{formatCurrency(Math.abs(Number(deleting?.value) || 0))}</strong>? O saldo e os
            totais serão recalculados.
            {deleting?.accountId ? ' A conta vinculada a este pagamento voltará a ficar pendente.' : ''}{' '}
            Esta ação não pode ser desfeita.
          </>
        }
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
        busy={deleteBusy}
      />

      {toast && (
        <div className="toast-stack">
          <div className={`toast toast-${toast.type}`} role="status">
            {toast.type === 'error' && <AlertCircle size={16} strokeWidth={2} style={{ verticalAlign: -2 }} />}{' '}
            {toast.message}
          </div>
        </div>
      )}
    </>
  );
}
