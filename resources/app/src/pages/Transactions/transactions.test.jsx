import { render, screen, within, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { Transactions } from './index.jsx';
import { FinancialContext } from '../../context/FinancialContext';
import { financialImportService } from '../../services/api/importacao';
import { financialService } from '../../services/api/financial';

/* Dados 100% fictícios. Testes em jsdom com serviços mockados: validam a lógica da
   página e as chamadas ao contrato; NÃO substituem a validação em navegador real
   com backend real. */

vi.mock('../../services/api/importacao', () => ({
  financialImportService: {
    updateImportedTransaction: vi.fn(),
    deleteImportedTransaction: vi.fn(),
  },
}));
vi.mock('../../services/api/financial', () => ({
  financialService: { getAllFinancialData: vi.fn() },
}));

const tx = (overrides) => ({
  id: 'tx-1',
  date: '2026-11-05',
  description: 'SALARIO EMPRESA',
  value: 5000,
  type: 'entrada',
  category: 'Salário',
  subcategory: 'Salário',
  line: 2,
  importedAt: '2026-12-05T10:00:00.000Z',
  ...overrides,
});

const baseTransactions = [
  tx(),
  tx({ id: 'tx-2', date: '2026-11-07', description: 'SUPERMERCADO BOM', value: -350.5, type: 'saída', category: 'Alimentação', line: 3 }),
  tx({ id: 'tx-3', date: '2026-12-03', description: 'ALUGUEL', value: -1500, type: 'saída', category: 'Moradia', line: 4 }),
  tx({ id: 'tx-4', date: '2026-12-01', description: 'PIX PARA CONTA PROPRIA', value: -200, type: 'transferencia', category: 'Transferências', line: 5 }),
];

const renderPage = (stateOverrides = {}, dispatch = vi.fn()) =>
  render(
    <FinancialContext.Provider
      value={{
        state: {
          salario: 0,
          accounts: [],
          categories: [],
          history: [],
          vehicleExpenses: [],
          importHistory: [],
          importedTransactions: baseTransactions,
          loading: false,
          error: null,
          selectedCategory: null,
          ...stateOverrides,
        },
        dispatch,
      }}
    >
      <Transactions />
    </FinancialContext.Provider>
  );

const rows = (container) => [...container.querySelectorAll('.tx-row')];
const descriptions = (container) => rows(container).map((row) => row.querySelector('.tx-description').textContent);

beforeEach(() => {
  vi.clearAllMocks();
});

describe('Transactions: listagem das transações persistidas', () => {
  test('lista importedTransactions (não o histórico mensal), da data mais recente para a mais antiga', () => {
    const { container } = renderPage({ history: [{ id: 'h', mes: '2026-12', saldoDisponivel: 1 }] });
    expect(descriptions(container)).toEqual(['ALUGUEL', 'PIX PARA CONTA PROPRIA', 'SUPERMERCADO BOM', 'SALARIO EMPRESA']);
    expect(container.querySelector('.panel-header span').textContent).toBe('4 itens');
  });

  test('mostra data formatada, categoria, tipo e valor com sinal sem deslocar o dia por fuso', () => {
    const { container } = renderPage();
    const salary = rows(container).find((row) => row.textContent.includes('SALARIO EMPRESA'));
    expect(salary.textContent).toContain('05/11/2026');
    expect(salary.textContent).toContain('Salário');
    expect(salary.textContent).toContain('Entrada');
    expect(salary.querySelector('.tx-amount').textContent).toMatch(/^\+R\$\s5\.000,00$/);
    const expense = rows(container).find((row) => row.textContent.includes('SUPERMERCADO'));
    expect(expense.querySelector('.tx-amount').textContent).toMatch(/^−R\$\s350,50$/);
    expect(expense.querySelector('.tx-amount')).toHaveClass('negative');
  });

  test('sem transações exibe o estado vazio orientando a importação', () => {
    renderPage({ importedTransactions: [] });
    expect(screen.getByText('Nenhuma transação encontrada')).toBeInTheDocument();
  });

  test('estado de erro é exibido quando o carregamento falha', () => {
    renderPage({ error: 'Falha ao carregar' });
    expect(screen.queryByTestId('transactions-list')).toBeNull();
  });

  test('usa chaves únicas por id (sem aviso de key do React)', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    renderPage();
    expect(errorSpy.mock.calls.flat().join(' ')).not.toMatch(/unique "key"/);
    errorSpy.mockRestore();
  });
});

describe('Transactions: busca e filtros', () => {
  test('busca por descrição, por categoria e por data formatada', () => {
    const { container } = renderPage();
    const search = screen.getByLabelText('Buscar transações');
    fireEvent.change(search, { target: { value: 'supermercado' } });
    expect(descriptions(container)).toEqual(['SUPERMERCADO BOM']);
    fireEvent.change(search, { target: { value: 'moradia' } });
    expect(descriptions(container)).toEqual(['ALUGUEL']);
    fireEvent.change(search, { target: { value: '05/11/2026' } });
    expect(descriptions(container)).toEqual(['SALARIO EMPRESA']);
  });

  test('filtra por tipo: entradas, saídas e transferências', () => {
    const { container } = renderPage();
    const type = screen.getByLabelText('Filtrar por tipo de movimentação');
    fireEvent.change(type, { target: { value: 'income' } });
    expect(descriptions(container)).toEqual(['SALARIO EMPRESA']);
    fireEvent.change(type, { target: { value: 'expense' } });
    expect(descriptions(container)).toEqual(['ALUGUEL', 'SUPERMERCADO BOM']);
    fireEvent.change(type, { target: { value: 'transfer' } });
    expect(descriptions(container)).toEqual(['PIX PARA CONTA PROPRIA']);
  });

  test('filtra por categoria e combina com a busca', () => {
    const { container } = renderPage();
    fireEvent.change(screen.getByLabelText('Filtrar por categoria'), { target: { value: 'Moradia' } });
    expect(descriptions(container)).toEqual(['ALUGUEL']);
    fireEvent.change(screen.getByLabelText('Buscar transações'), { target: { value: 'zzz' } });
    expect(screen.getByText('Nenhuma transação corresponde aos filtros')).toBeInTheDocument();
  });

  test('"Limpar filtros" restaura a lista completa', () => {
    const { container } = renderPage();
    fireEvent.change(screen.getByLabelText('Buscar transações'), { target: { value: 'aluguel' } });
    expect(descriptions(container)).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: /Limpar filtros/ }));
    expect(descriptions(container)).toHaveLength(4);
  });
});

describe('Transactions: editar e excluir', () => {
  test('excluir pede confirmação, chama o endpoint, recarrega os dados e atualiza o estado', async () => {
    financialImportService.deleteImportedTransaction.mockResolvedValue({ ok: true });
    const refreshed = { importedTransactions: [] };
    financialService.getAllFinancialData.mockResolvedValue(refreshed);
    const dispatch = vi.fn();
    renderPage({}, dispatch);

    fireEvent.click(screen.getByRole('button', { name: 'Excluir transação ALUGUEL' }));
    const dialog = screen.getByRole('alertdialog');
    expect(financialImportService.deleteImportedTransaction).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Excluir' }));

    await waitFor(() => expect(financialImportService.deleteImportedTransaction).toHaveBeenCalledWith('tx-3'));
    await waitFor(() => expect(dispatch).toHaveBeenCalledWith({ type: 'SET_DATA', payload: refreshed }));
  });

  test('cancelar a exclusão não chama o endpoint', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Excluir transação ALUGUEL' }));
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancelar' }));
    expect(financialImportService.deleteImportedTransaction).not.toHaveBeenCalled();
  });

  test('falha ao excluir mostra erro e não altera o estado', async () => {
    financialImportService.deleteImportedTransaction.mockRejectedValue(new Error('Erro na requisição: Transação não encontrada'));
    const dispatch = vi.fn();
    renderPage({}, dispatch);
    fireEvent.click(screen.getByRole('button', { name: 'Excluir transação ALUGUEL' }));
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Excluir' }));
    expect(await screen.findByText(/Transação não encontrada/)).toBeInTheDocument();
    expect(dispatch).not.toHaveBeenCalled();
  });

  test('editar envia somente os campos alterados e recarrega os dados', async () => {
    financialImportService.updateImportedTransaction.mockResolvedValue({ ok: true });
    financialService.getAllFinancialData.mockResolvedValue({ importedTransactions: [] });
    const dispatch = vi.fn();
    renderPage({}, dispatch);

    fireEvent.click(screen.getByRole('button', { name: 'Editar transação SUPERMERCADO BOM' }));
    fireEvent.change(screen.getByLabelText('Categoria', { selector: '#tx-category' }), { target: { value: 'Mercado' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));

    await waitFor(() =>
      expect(financialImportService.updateImportedTransaction).toHaveBeenCalledWith('tx-2', { category: 'Mercado' })
    );
    await waitFor(() => expect(dispatch).toHaveBeenCalledWith({ type: 'SET_DATA', payload: { importedTransactions: [] } }));
  });

  test('descrição vazia é bloqueada no cliente e não chama a API', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Editar transação SUPERMERCADO BOM' }));
    fireEvent.change(screen.getByLabelText('Descrição'), { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(screen.getByText('Informe a descrição da transação.')).toBeInTheDocument();
    expect(financialImportService.updateImportedTransaction).not.toHaveBeenCalled();
  });
});
