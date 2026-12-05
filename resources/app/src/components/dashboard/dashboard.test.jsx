import { render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { CategoryDistribution } from './index.jsx';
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
