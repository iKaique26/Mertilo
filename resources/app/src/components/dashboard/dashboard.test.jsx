import { render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { CategoryDistribution, HistoryPanel, StatsGrid } from './index.jsx';
import { Dashboard } from '../../pages/Dashboard';
import { FinancialContext } from '../../context/FinancialContext';
import { PrivacyProvider } from '../../context/PrivacyContext';

/* Dados 100% fictícios. Os testes abaixo rodam em jsdom (não em navegador
   real): validam lógica/DOM, não layout calculado. */

const FALLBACK_COLOR = 'var(--dashboard-text-muted)';

const swatchOf = (nome) => screen.getByLabelText(`Cor ${nome}`);

beforeEach(() => {
  localStorage.clear();
  global.fetch = vi.fn();
});

describe('CategoryDistribution', () => {
  test('sem categorias não renderiza nada e não lança erro', () => {
    const { container } = render(<CategoryDistribution categories={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  test('sem a prop categories também não lança erro', () => {
    const { container } = render(<CategoryDistribution />);
    expect(container).toBeEmptyDOMElement();
  });

  test('uma única categoria usa a própria cor e é Top 1', () => {
    render(<CategoryDistribution categories={[{ id: 'c1', nome: 'Moradia', cor: '#8B5CF6', gasto: 1500 }]} />);

    expect(screen.getByText('Moradia')).toBeInTheDocument();
    expect(screen.getByText('Top 1')).toBeInTheDocument();
    expect(swatchOf('Moradia')).toHaveStyle({ backgroundColor: '#8B5CF6' });
  });

  test('várias categorias: cada swatch e barra usam a cor da própria categoria', () => {
    const categories = [
      { id: 'c1', nome: 'Moradia', cor: '#8B5CF6', gasto: 1500 },
      { id: 'c2', nome: 'Alimentação', cor: '#f59e0b', gasto: 900 },
      { id: 'c3', nome: 'Transporte', cor: '#10b981', gasto: 500 },
    ];
    const { container } = render(<CategoryDistribution categories={categories} />);

    categories.forEach((category) => {
      expect(swatchOf(category.nome)).toHaveStyle({ backgroundColor: category.cor });
    });

    const barColors = [...container.querySelectorAll('.category-row')].map((row) => {
      const swatch = row.querySelector('.swatch');
      return swatch.style.backgroundColor;
    });
    expect(new Set(barColors).size).toBe(3);
  });

  test('nomes diferentes são todos renderizados e ordenados por gasto (maior primeiro)', () => {
    const categories = [
      { id: 'c1', nome: 'Lazer', cor: '#3b82f6', gasto: 100 },
      { id: 'c2', nome: 'Saúde', cor: '#ef4444', gasto: 700 },
      { id: 'c3', nome: 'Educação', cor: '#10b981', gasto: 400 },
    ];
    const { container } = render(<CategoryDistribution categories={categories} />);

    const names = [...container.querySelectorAll('.category-label strong')].map((el) => el.textContent);
    expect(names).toEqual(['Saúde', 'Educação', 'Lazer']);
  });

  test('categoria sem cor recebe a cor neutra de fallback, sem lançar erro', () => {
    render(<CategoryDistribution categories={[
      { id: 'c1', nome: 'Com cor', cor: '#10b981', gasto: 200 },
      { id: 'c2', nome: 'Sem cor', gasto: 100 },
    ]} />);

    expect(swatchOf('Com cor')).toHaveStyle({ backgroundColor: '#10b981' });
    expect(swatchOf('Sem cor').style.backgroundColor).toBe(FALLBACK_COLOR);
  });

  test('a cor de uma categoria nunca vaza para outra (distribuição correta)', () => {
    render(<CategoryDistribution categories={[
      { id: 'c1', nome: 'A', cor: '#111111', gasto: 300 },
      { id: 'c2', nome: 'B', gasto: 200 },
      { id: 'c3', nome: 'C', cor: '#333333', gasto: 100 },
    ]} />);

    expect(swatchOf('A')).toHaveStyle({ backgroundColor: '#111111' });
    expect(swatchOf('B').style.backgroundColor).toBe(FALLBACK_COLOR);
    expect(swatchOf('C')).toHaveStyle({ backgroundColor: '#333333' });
  });

  test('Top 1..3 pela posição no ranking, mesmo sem id; demais sem rótulo Top', () => {
    const { container } = render(<CategoryDistribution categories={[
      { nome: 'A', cor: '#111111', gasto: 400 },
      { nome: 'B', cor: '#222222', gasto: 300 },
      { nome: 'C', cor: '#333333', gasto: 200 },
      { nome: 'D', cor: '#444444', gasto: 100 },
    ]} />);

    expect(screen.getByText('Top 1')).toBeInTheDocument();
    expect(screen.getByText('Top 2')).toBeInTheDocument();
    expect(screen.getByText('Top 3')).toBeInTheDocument();
    expect(screen.queryByText('Top 4')).not.toBeInTheDocument();
    expect(container.querySelectorAll('.category-row-top')).toHaveLength(3);
  });

  test('categoria sem nome usa o rótulo "Sem nome"', () => {
    render(<CategoryDistribution categories={[{ id: 'c1', cor: '#8B5CF6', gasto: 50 }]} />);
    expect(screen.getByText('Sem nome')).toBeInTheDocument();
  });

  test('gasto inválido/zero não gera NaN nem erro de renderização', () => {
    const { container } = render(<CategoryDistribution categories={[
      { id: 'c1', nome: 'Zero', cor: '#8B5CF6', gasto: 0 },
      { id: 'c2', nome: 'Inválido', cor: '#f59e0b', gasto: 'abc' },
    ]} />);

    expect(container.textContent).not.toMatch(/NaN/);
  });
});

describe('Dashboard (integração com CategoryDistribution e wrapper .dashboard)', () => {
  const baseState = {
    salario: 8000,
    accounts: [{ id: 'acc-1', nome: 'Aluguel', valor: 2500, categoria: 'Moradia', isFixed: true, data: '2026-01-01' }],
    history: [],
    vehicleExpenses: [],
    importHistory: [],
    importedTransactions: [],
    loading: false,
    error: null,
    selectedCategory: null,
  };

  const renderDashboard = (categories) => render(
    <PrivacyProvider>
      <FinancialContext.Provider value={{ state: { ...baseState, categories }, dispatch: vi.fn() }}>
        <Dashboard />
      </FinancialContext.Provider>
    </PrivacyProvider>
  );

  test('renderiza com categorias sem ReferenceError e expõe o wrapper .dashboard', () => {
    const { container } = renderDashboard([
      { id: 'cat-1', nome: 'Alimentação', cor: '#f59e0b', percentual: 40, gasto: 1400 },
      { id: 'cat-2', nome: 'Transporte', cor: '#3b82f6', percentual: 25, gasto: 900 },
      { id: 'cat-3', nome: 'Lazer', gasto: 300 },
    ]);

    const wrapper = container.querySelector('.dashboard');
    expect(wrapper).not.toBeNull();
    expect(within(wrapper).getByText('Alimentação')).toBeInTheDocument();
    expect(within(wrapper).getByLabelText('Cor Alimentação')).toHaveStyle({ backgroundColor: '#f59e0b' });
    expect(within(wrapper).getByLabelText('Cor Lazer').style.backgroundColor).toBe(FALLBACK_COLOR);
  });

  test('renderiza sem categorias e mantém o HeroCard e os indicadores', () => {
    const { container } = renderDashboard([]);

    const wrapper = container.querySelector('.dashboard');
    expect(wrapper).not.toBeNull();
    expect(wrapper.querySelector('.hero-card')).not.toBeNull();
    expect(wrapper.querySelectorAll('.stat-card').length).toBeGreaterThan(0);
  });
});

describe('StatsGrid (disponibilidade de dados: zero é valor válido)', () => {
  const stats = (props) => render(<StatsGrid {...props} />).container.querySelectorAll('.stat-card');

  test('zero em todos os indicadores mostra os 4 cards (não confunde 0 com ausência)', () => {
    const cards = stats({ salario: 0, totalExpenses: 0, saldo: 0, gastoMedio: 0 });
    expect(cards).toHaveLength(4);
  });

  test('null/undefined ocultam apenas o indicador sem dado', () => {
    const cards = stats({ salario: 5000, totalExpenses: 100, saldo: null, gastoMedio: undefined });
    expect(cards).toHaveLength(2);
  });

  test('saldo negativo e positivo recebem o tom correspondente', () => {
    const negative = render(<StatsGrid salario={0} totalExpenses={10} saldo={-50} gastoMedio={0} />).container;
    expect(negative.querySelectorAll('.stat-card.negative').length).toBeGreaterThan(0);
    expect(within(negative).getByText('Saldo negativo: R$ 50,00')).toBeInTheDocument();
    const positive = render(<StatsGrid salario={0} totalExpenses={10} saldo={50} gastoMedio={0} />).container;
    expect(within(positive).getByText('Saldo positivo: R$ 50,00')).toBeInTheDocument();
  });
});

describe('HistoryPanel (chaves estáveis e campos do histórico mensal real)', () => {
  test('entradas sem id (histórico mensal) não geram aviso de key e usam mes/saldoDisponivel', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { container } = render(<HistoryPanel history={[
      { mes: '2026-12', saldoDisponivel: 8026.6, criadoEm: '2026-12-05T10:00:00.000Z' },
      { mes: '2026-11', saldoDisponivel: -120, criadoEm: '2026-12-05T10:00:00.000Z' },
    ]} />);

    expect(errorSpy.mock.calls.flat().join(' ')).not.toMatch(/unique "key"/);
    expect(container.textContent).toContain('12/2026');
    expect(container.textContent).not.toMatch(/Invalid Date|undefined|NaN/);
    expect(container.querySelectorAll('.history-row')).toHaveLength(2);
    errorSpy.mockRestore();
  });

  test('entradas no formato antigo (id/categoria/data/valor) continuam renderizando', () => {
    const { container } = render(<HistoryPanel history={[
      { id: 'h1', categoria: 'Mercado', data: '2026-01-10T12:00:00.000Z', valor: -90 },
    ]} />);
    expect(within(container).getByText('Mercado')).toBeInTheDocument();
    expect(container.textContent).toContain('R$');
  });
});

describe('Dashboard: destaque da maior despesa', () => {
  const stateWith = (categories) => ({
    salario: 10000,
    accounts: [],
    history: [],
    vehicleExpenses: [],
    importHistory: [],
    importedTransactions: [],
    loading: false,
    error: null,
    selectedCategory: null,
    categories,
  });
  const renderWith = (categories) => render(
    <PrivacyProvider>
      <FinancialContext.Provider value={{ state: stateWith(categories), dispatch: vi.fn() }}>
        <Dashboard />
      </FinancialContext.Provider>
    </PrivacyProvider>
  );

  test('nome, valor e percentual ficam em elementos separados (sem texto colado)', () => {
    const { container } = renderWith([{ id: 'c1', nome: 'Moradia', cor: '#8B5CF6', gasto: 1500 }]);
    const box = container.querySelector('.expense-highlight');
    expect(box).not.toBeNull();
    expect(box.querySelector('.expense-highlight__title').textContent).toBe('Sua maior despesa registrada foi com Moradia');
    expect(box.querySelector('.expense-highlight__value').textContent).toMatch(/1\.500,00/);
    expect(box.querySelector('.expense-highlight__share').textContent).toBe('15.0% das suas entradas registradas');
    expect(box.textContent).not.toMatch(/\d,\d{2}\d/);
  });

  test('sem gasto registrado não exibe a maior despesa', () => {
    const { container } = renderWith([{ id: 'c1', nome: 'Moradia', cor: '#8B5CF6', gasto: 0 }]);
    expect(container.querySelector('.expense-highlight')).toBeNull();
  });

  test('sem entradas registradas o percentual não é inventado (omitido)', () => {
    const { container } = render(
      <PrivacyProvider>
        <FinancialContext.Provider value={{ state: {
          ...stateWith([{ id: 'c1', nome: 'Moradia', cor: '#8B5CF6', gasto: 1500 }]),
          salario: 0,
          summary: { receitaTotal: 0, receitaRealizada: 0, saldoTotal: -1500, despesasImportadas: 1500 },
        }, dispatch: vi.fn() }}>
          <Dashboard />
        </FinancialContext.Provider>
      </PrivacyProvider>
    );
    const box = container.querySelector('.expense-highlight');
    expect(box.querySelector('.expense-highlight__value').textContent).toMatch(/1\.500,00/);
    expect(box.querySelector('.expense-highlight__share')).toBeNull();
  });
});

describe('Dashboard: Saídas realizadas e contas pendentes separadas', () => {
  const renderWithSummary = (summary, accounts = []) => render(
    <PrivacyProvider>
      <FinancialContext.Provider value={{ state: {
        salario: 0, accounts, history: [], vehicleExpenses: [], importHistory: [], importedTransactions: [],
        loading: false, error: null, selectedCategory: null, categories: [], summary,
      }, dispatch: vi.fn() }}>
        <Dashboard />
      </FinancialContext.Provider>
    </PrivacyProvider>
  );
  const card = (container, label) => [...container.querySelectorAll('.stat-card')]
    .find((c) => c.querySelector('.stat-label').textContent.trim() === label)
    .querySelector('.stat-value').textContent;
  const saidas = (container) => card(container, 'Saídas');

  test('despesas importadas aparecem em Saídas', () => {
    const { container } = renderWithSummary({ receitaTotal: 300, receitaRealizada: 300, saldoTotal: -600, despesasImportadas: 900 });
    expect(saidas(container)).toMatch(/900,00/);
  });

  test('contas pendentes NÃO somam em Saídas nem no saldo e aparecem separadas', () => {
    const { container } = renderWithSummary(
      { receitaTotal: 5000, receitaRealizada: 5000, saldoTotal: 5000, despesasImportadas: 0, contasPendentes: { total: 300, quantidade: 2 } },
      [
        { id: 'a1', nome: 'Internet', valor: 180, categoria: 'Moradia', isFixed: true, status: 'pendente' },
        { id: 'a2', nome: 'Luz', valor: 120, categoria: 'Moradia', isFixed: false, status: 'pendente' },
      ]
    );
    expect(saidas(container)).toMatch(/0,00/);
    expect(card(container, 'Saldo')).toMatch(/5\.000,00/);
    const note = container.querySelector('.pending-bills');
    expect(note).not.toBeNull();
    expect(note.textContent).toMatch(/2 contas a pagar/);
    expect(note.textContent).toMatch(/300,00/);
    expect(note.textContent).toMatch(/não descontado do saldo/i);
  });

  test('após pagar uma conta: saída realizada, saldo reduzido e apenas a restante pendente', () => {
    const { container } = renderWithSummary(
      { receitaTotal: 5000, receitaRealizada: 5000, saldoTotal: 4820, despesasImportadas: 180, contasPendentes: { total: 120, quantidade: 1 } },
      [
        { id: 'a1', nome: 'Internet', valor: 180, categoria: 'Moradia', isFixed: true, status: 'paga' },
        { id: 'a2', nome: 'Luz', valor: 120, categoria: 'Moradia', isFixed: false, status: 'pendente' },
      ]
    );
    expect(saidas(container)).toMatch(/180,00/);
    expect(card(container, 'Saldo')).toMatch(/4\.820,00/);
    expect(container.querySelector('.pending-bills').textContent).toMatch(/1 conta a pagar/);
    expect(container.querySelector('.pending-bills').textContent).toMatch(/120,00/);
  });

  test('sem contas pendentes o aviso não é exibido', () => {
    const { container } = renderWithSummary({ receitaTotal: 0, saldoTotal: 0, despesasImportadas: 0 });
    expect(container.querySelector('.pending-bills')).toBeNull();
  });

  test('summary.despesaTotal, quando enviado, tem prioridade', () => {
    const { container } = renderWithSummary({ receitaTotal: 0, saldoTotal: 0, despesaTotal: 250, despesasImportadas: 900 });
    expect(saidas(container)).toMatch(/250,00/);
  });
});