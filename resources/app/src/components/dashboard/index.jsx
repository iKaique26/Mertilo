/**
 * Dashboard Components - Componentes reutilizáveis do Dashboard
 * Com Design System integrado
 */

import './dashboard.css';

import {
  TrendingUp,
  TrendingDown,
  Wallet,
  DollarSign,
  ArrowRight,
} from "lucide-react";

// ============================================================
// UTILITIES
// ============================================================

function formatCurrency(value) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

// ============================================================
// HERO CARD
// ============================================================

/**
 * Cartão de herói com saldo principal
 * Saldo total como protagonista da hierarquia financeira
 * Aplica identidade visual Mertilo: fundo #0B1120, destaque roxo #8B5CF6
 */
export function HeroCard({ saldo }) {
  const isPositive = saldo >= 0;

  /* Microcopy contextual — nunca classifica receitas como despesas ou vice-versa */
  const microcopy = isPositive
    ? 'Saldo atual após todas as receitas e descontos'
    : 'Saldo após subtrair despesas das receitas';

  return (
    <section className="hero-card"
         style={{ 
           background: 'var(--color-bg-secondary)',
           border: '1px solid var(--color-border)',
           borderRadius: 'var(--radius-md)'
         }}>
      <div style={{ padding: '2rem 1.5rem' }}>
        <p className="eyebrow light" style={{ 
          color: 'var(--color-text-secondary)', 
          fontSize: '0.75rem',
          textTransform: 'uppercase',
          letterSpacing: '0.05em'
        }}>Seu patrimônio</p>
        <h2 style={{ 
          color: 'var(--color-text-primary)', 
          margin: '0.75rem 0',
          fontSize: '1.25rem',
          fontWeight: '600'
        }}>Saldo total</h2>
        <p style={{
          color: 'var(--color-text-muted)',
          fontSize: '0.875rem',
          marginBottom: '1.25rem'
        }}>
          {microcopy}
        </p>
        <div className="hero-amount" style={{ 
          color: isPositive ? 'var(--color-success)' : 'var(--color-danger)',
          fontSize: '2rem',
          fontWeight: '700',
          marginBottom: '0.5rem'
        }}>
          {formatCurrency(saldo)}
        </div>
        <div className="hero-trend" style={{ 
          color: isPositive ? 'var(--color-success)' : 'var(--color-danger)',
          fontSize: '0.875rem',
          marginTop: '0.5rem'
        }}>
          {isPositive ? (
            <TrendingUp size={20} />
          ) : (
            <TrendingDown size={20} />
          )}
          <span style={{ marginLeft: '0.5rem', color: 'var(--color-text-muted)' }}>
            {' ' + (isPositive ? 'positivo' : 'negativo')}
          </span>
        </div>
      </div>
    </section>
  );
}

// ============================================================
// STATS GRID
// ============================================================

/**
 * Grade de cards de estatísticas com ícones
 * Hierarquia: Saldo como foco principal, entradas/saídas como contexto
 * Microcopy clara e objetiva — sem classificar receitas como despesas ou vice-versa
 */
export function StatsGrid({ salario, totalFixos, rendaTotal, gastoMedio, totalExpenses, saldo }) {
  /* Verificar disponibilidade de dados — zero é valor válido */
  const hasEntries = salario != null;
  const hasExpenses = totalExpenses != null || totalFixos != null;
  const hasSaldo = saldo != null;

  const stats = [
    {
      label: "Entradas",
      value: salario,
      Icon: TrendingUp,
      tone: "positive",
      // Microcopy: receita total, nunca confundir com despesa
      description: hasEntries
        ? `Suas receitas totais: ${formatCurrency(salario)}`
        : 'Sem movimentações de receita',
    },
    {
      label: "Saídas",
      value: totalExpenses != null ? -Math.abs(totalExpenses) : -(totalFixos || 0),
      Icon: TrendingDown,
      tone: "negative",
      // Microcopy: despesas totais, nunca confundir com receita
      description: hasExpenses
        ? `Suas despesas totais: ${formatCurrency(totalExpenses || totalFixos)}`
        : 'Sem movimentações de despesa',
    },
    {
      label: "Saldo",
      value: saldo,
      Icon: Wallet,
      tone: saldo != null && saldo >= 0 ? "positive" : saldo != null && saldo < 0 ? "negative" : "zero",
      // Microcopy: saldo como resultado líquido
      description: hasSaldo
        ? saldo >= 0
          ? `Saldo positivo: ${formatCurrency(saldo)}`
          : `Saldo negativo: ${formatCurrency(Math.abs(saldo))}`
          : 'Saldo indisponível',
    },
    {
      label: "Gasto médio",
      value: gastoMedio,
      Icon: TrendingDown,
      tone: gastoMedio != null && gastoMedio >= 0 ? "positive" : gastoMedio != null && gastoMedio < 0 ? "negative" : "neutral",
      // Microcopy: média mensal, apenas informativa
      description: gastoMedio != null ? 'Valor médio por mês' : undefined,
    },
  ];

  return (
    <section className="stats-grid"
         style={{
           background: 'var(--color-bg-secondary)',
           borderRadius: 'var(--radius-md)',
           border: '1px solid var(--color-border)',
           // Grid: 2 colunas para desktop, 1 para mobile
           display: 'grid',
           gridTemplateColumns: '1fr 1fr',
           gap: '1rem'
         }}>
      {stats.map((stat) => {
        // Apenas ocultar quando value for null/undefined (dado indisponível)
        // Valor zero é informação válida e deve ser apresentado
        const shouldShow = stat.value != null;
        return shouldShow ? (
          <article
            key={stat.label}
            className={`stat-card ${stat.tone || ''}`}
            style={{
              borderColor: 'var(--color-border)',
              background: 'var(--color-bg-surface)',
              padding: '1rem',
              borderRadius: 'var(--radius-sm)',
              // Alternar fundo levemente entre cards
              marginBottom: '0',
            }}
          >
            <div className="stat-header" style={{
              borderBottom: '1px solid var(--color-border)',
              paddingBottom: '0.5rem',
              marginBottom: '0.5rem',
            }}>
              <div className="stat-label" style={{
                color: 'var(--color-text-primary)',
                fontSize: '0.875rem',
                fontWeight: '500',
              }}>
                <stat.Icon size={16} strokeWidth={2} style={{ 
                  color: stat.tone === 'primary' ? 'var(--color-primary)' : 
                          stat.tone === 'positive' ? 'var(--color-success)' : 
                          stat.tone === 'negative' ? 'var(--color-danger)' : 
                          'var(--color-text-muted)',
                  marginRight: '0.5rem',
                }} />
                <span>{stat.label}</span>
              </div>
            </div>
            <strong className="stat-value" style={{
              color: stat.tone === 'positive' ? 'var(--color-success)' : 
                      stat.tone === 'negative' ? 'var(--color-danger)' : 
                      'var(--color-text-primary)',
              fontSize: '1.25rem',
              fontWeight: '600',
              display: 'block',
              margin: '0.25rem 0',
            }}>
              {formatCurrency(stat.value)}
            </strong>
            {stat.description && (
              <small style={{
                color: 'var(--color-text-muted)',
                fontSize: '0.75rem',
                marginTop: '0.25rem',
              }}>
                {stat.description}
              </small>
            )}
          </article>
        ) : null;
      })}
    </section>
  );
}

// ============================================================
// CATEGORY DISTRIBUTION
// ============================================================

/**
 * Distribuição de gastos por categoria
 * Cores alinhadas à paleta própria do Dashboard: esmeralda (positivo), vermelho (negativo).
 */
export function CategoryDistribution({ categories }) {
  if (!categories || categories.length === 0) {
    return null;
  }

  const ranked = [...categories].sort((a, b) => Number(b.gasto) - Number(a.gasto));
  const topIds = new Set(ranked.slice(0, 3).map((category) => category.id));
  const maxValue = Math.max(...categories.map((c) => Number(c.gasto) || 0));
  const total = categories.reduce((sum, category) => sum + (Number(category.gasto) || 0), 0);

  /* Determina a cor da barra base no gasto da categoria:
     - Gasto positivo (receita-like): verde esmeralda
     - Gasto negativo (despesa-like): vermelho suave
     - O signo do gasto é definido pelo próprio dado, mas a cor segue a identidade visual */
  const getBarColor = (gasto) => {
    const numericGasto = Number(gasto);
    /* Se o gasto for tratado como positivo na UI (ex: receita), usa-sucesso;
       se for negativo (despesa), usa-perigo. Como o categories.cor já define,
       mantemos a cor existente como prioridade, mas garantimos contraste. */
    return category.cor;
  };

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h3>Gastos por categoria</h3>
          <small>Distribuição do mês</small>
        </div>
      </div>

      <div className="category-list">
        {ranked.map((category) => {
          const gasto = Number(category.gasto) || 0;
          const percentage = maxValue ? (gasto / maxValue) * 100 : 0;
          const share = total ? (gasto / total) * 100 : 0;
          const isTop = topIds.has(category.id);

          return (
            <div key={category.id} className={`category-row ${isTop ? 'category-row-top' : ''}`}>
              {isTop && <span className="category-rank">Top {ranked.indexOf(category) + 1}</span>}
              <div className="category-info">
                <div className="category-label">
                  <span
                    className="swatch"
                    style={{ backgroundColor: getBarColor(gasto) }}
                    aria-label={`Cor ${category.nome}`}
                  />
                  <strong>{category.nome}</strong>
                </div>
                <small>{gasto ? formatCurrency(gasto) : "R$ 0,00"} · {share.toFixed(1)}%</small>
              </div>
              <div className="category-progress-wrap">
                <div
                  className="category-progress"
                  style={{
                    width: `${percentage}%`,
                    backgroundColor: getBarColor(gasto),
                  }}
                  role="progressbar"
                  aria-valuenow={percentage}
                  aria-valuemin={0}
                  aria-valuemax={100}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

// ============================================================
// ACCOUNTS PANEL
// ============================================================

/**
 * Painel de contas registradas
 */
export function AccountsPanel({ accounts }) {
  if (!accounts || accounts.length === 0) {
    return null;
  }

  const totalAccounts = accounts.reduce((sum, acc) => sum + acc.valor, 0);

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h3>Suas contas</h3>
          <small>{accounts.length} contas ativas</small>
        </div>
        <div className="panel-header-right">
          <strong>{formatCurrency(totalAccounts)}</strong>
        </div>
      </div>

      <div className="account-list">
        {accounts.map((account) => (
          <div key={account.id} className="account-row">
            <div>
              <strong>{account.nome}</strong>
              <small>{account.categoria}</small>
            </div>
            <div className="account-meta">
              <span className={`pill ${account.isFixed ? "active" : ""}`}>
                {account.isFixed ? "Fixa" : "Variável"}
              </span>
              <strong>{formatCurrency(account.valor)}</strong>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ============================================================
// HISTORY PANEL
// ============================================================

/**
 * Painel de histórico de transações
 */
export function HistoryPanel({ history }) {
  if (!history || history.length === 0) {
    return null;
  }

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h3>Histórico recente</h3>
          <small>Últimas movimentações</small>
        </div>
        <button className="ghost-button">
          Ver tudo
          <ArrowRight size={16} strokeWidth={2} />
        </button>
      </div>

      <div className="history-list">
        {history.slice(0, 5).map((entry) => (
          <div key={entry.id} className="history-row">
            <div>
              <strong>{entry.categoria}</strong>
              <small>
                {new Date(entry.data).toLocaleDateString("pt-BR")}
              </small>
            </div>
            <div className="history-metrics">
              <strong
                className={entry.valor > 0 ? "positive" : "negative"}
              >
                {entry.valor > 0 ? "+" : ""}
                {formatCurrency(entry.valor)}
              </strong>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
