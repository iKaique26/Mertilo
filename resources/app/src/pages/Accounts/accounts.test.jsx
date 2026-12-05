import { render, screen, within, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { Accounts } from './index.jsx';
import { Categories } from '../Categories/index.jsx';
import { FinancialContext } from '../../context/FinancialContext';
import { financialService } from '../../services/api/financial';

/* Dados 100% fictícios. Testes em jsdom com serviços mockados: validam a lógica das páginas
   e o contrato com a API; NÃO substituem a validação em navegador real com backend real. */

vi.mock('../../services/api/financial', () => ({
  financialService: {
    payAccount: vi.fn(),
    getAllFinancialData: vi.fn(),
    createAccount: vi.fn(),
    updateAccount: vi.fn(),
    deleteAccount: vi.fn(),
    createCategory: vi.fn(),
    updateCategory: vi.fn(),
    deleteCategory: vi.fn(),
  },
}));

const baseState = {
  salario: 0,
  accounts: [],
  categories: [],
  history: [],
  vehicleExpenses: [],
  importHistory: [],
  importedTransactions: [],
  loading: false,
  error: null,
  selectedCategory: null,
};

const renderWith = (Page, stateOverrides = {}, dispatch = vi.fn()) =>
  render(
    <FinancialContext.Provider value={{ state: { ...baseState, ...stateOverrides }, dispatch }}>
      <Page />
    </FinancialContext.Provider>
  );

const cardValue = (container, label) =>
  [...container.querySelectorAll('.stat-card')]
    .find((c) => c.querySelector('.stat-label').textContent.trim() === label)
    .querySelector('.stat-value').textContent;

const pendingAccounts = [
  { id: 'a1', nome: 'Internet', valor: 180, categoria: 'Moradia', isFixed: true, status: 'pendente' },
  { id: 'a2', nome: 'Luz', valor: 120, categoria: 'Moradia', isFixed: false, status: 'pendente' },
];

beforeEach(() => {
  vi.clearAllMocks();
});

describe('Contas: compromissos futuros não reduzem o saldo', () => {
  test('saldo 5.000 com pendentes 180 + 120: saldo permanece 5.000 e a pagar = 300', () => {
    const { container } = renderWith(Accounts, {
      accounts: pendingAccounts,
      summary: { saldoTotal: 5000, receitaRealizada: 5000, despesasImportadas: 0 },
    });
    expect(cardValue(container, 'A pagar')).toMatch(/300,00/);
    expect(cardValue(container, 'Saldo disponível')).toMatch(/5\.000,00/);
    expect(container.textContent).toMatch(/Após pagar as pendentes: R\$\s?4\.700,00/);
    expect(screen.getAllByText('Pendente')).toHaveLength(2);
  });

  test('conta paga aparece como Paga, sem botão Pagar, e não entra em "A pagar"', () => {
    const { container } = renderWith(Accounts, {
      accounts: [{ ...pendingAccounts[0], status: 'paga' }, pendingAccounts[1]],
      summary: { saldoTotal: 4820, receitaRealizada: 5000, despesasImportadas: 180 },
    });
    expect(cardValue(container, 'A pagar')).toMatch(/120,00/);
    expect(cardValue(container, 'Saldo disponível')).toMatch(/4\.820,00/);
    expect(screen.getByText('Paga')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Pagar conta Internet' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Pagar conta Luz' })).toBeInTheDocument();
  });

  test('Pagar chama a API uma vez, recarrega os dados e confirma ao usuário', async () => {
    const refreshed = { salario: 0, contas: [], categorias: [], historico: [], vexpenses: [] };
    financialService.payAccount.mockResolvedValue({ conta: { ...pendingAccounts[0], status: 'paga' }, movimentacao: {}, jaPaga: false });
    financialService.getAllFinancialData.mockResolvedValue(refreshed);
    const dispatch = vi.fn();
    renderWith(Accounts, { accounts: pendingAccounts, summary: { saldoTotal: 5000 } }, dispatch);

    fireEvent.click(screen.getByRole('button', { name: 'Pagar conta Internet' }));

    await waitFor(() => expect(dispatch).toHaveBeenCalledWith({ type: 'SET_DATA', payload: refreshed }));
    expect(financialService.payAccount).toHaveBeenCalledTimes(1);
    expect(financialService.payAccount).toHaveBeenCalledWith('a1');
    expect(await screen.findByText(/Pagamento de "Internet" registrado/)).toBeInTheDocument();
  });

  test('falha ao pagar exibe erro e não recarrega o estado', async () => {
    financialService.payAccount.mockRejectedValue(new Error('Erro na requisição: Conta não encontrada'));
    const dispatch = vi.fn();
    renderWith(Accounts, { accounts: pendingAccounts, summary: { saldoTotal: 5000 } }, dispatch);

    fireEvent.click(screen.getByRole('button', { name: 'Pagar conta Luz' }));

    expect(await screen.findByText('Conta não encontrada')).toBeInTheDocument();
    expect(dispatch).not.toHaveBeenCalled();
    expect(financialService.getAllFinancialData).not.toHaveBeenCalled();
  });

  test('pluralização: "1 item" e "2 itens" (nunca "itemns")', () => {
    const one = renderWith(Accounts, { accounts: [pendingAccounts[0]], summary: { saldoTotal: 0 } });
    expect(within(one.container).getByText('1 item')).toBeInTheDocument();
    one.unmount();
    const two = renderWith(Accounts, { accounts: pendingAccounts, summary: { saldoTotal: 0 } });
    expect(within(two.container).getByText('2 itens')).toBeInTheDocument();
    expect(two.container.textContent).not.toMatch(/itemns/);
  });
});

describe('Categorias', () => {
  test('pluralização: "1 item" e "2 itens" (nunca "itemns")', () => {
    const one = renderWith(Categories, { categories: [{ id: 'c1', nome: 'Moradia', cor: '#8B5CF6', percentual: 0.4 }] });
    expect(within(one.container).getByText('1 item')).toBeInTheDocument();
    one.unmount();
    const two = renderWith(Categories, {
      categories: [
        { id: 'c1', nome: 'Moradia', cor: '#8B5CF6', percentual: 0.4 },
        { id: 'c2', nome: 'Lazer', cor: '#3B82F6', percentual: 0.1 },
      ],
    });
    expect(within(two.container).getByText('2 itens')).toBeInTheDocument();
    expect(two.container.textContent).not.toMatch(/itemns/);
  });

  test('categoria sintética (imported-*) não oferece editar/excluir e é identificada', () => {
    renderWith(Categories, {
      categories: [
        { id: 'c1', nome: 'Moradia', cor: '#8B5CF6', percentual: 0.4 },
        { id: 'imported-0-Mercado', nome: 'Mercado', cor: '#6366F1', percentual: 0, gasto: 300 },
      ],
    });
    expect(screen.getByRole('button', { name: 'Editar categoria Moradia' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Editar categoria Mercado' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Excluir categoria Mercado' })).toBeNull();
    expect(screen.getByText('Da importação')).toBeInTheDocument();
  });
});
