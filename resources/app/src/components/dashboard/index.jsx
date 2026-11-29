/**
 * Dashboard Components - Componentes reutilizáveis do Dashboard
 * Com Design System integrado
 */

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
        {/* Microcopy: explicação do indicador */}
        <p style={{
          color: 'var(--color-text-muted)',
          fontSize: '0.875rem',
          marginBottom: '1.25rem'
        }}>
          {isPositive ? (
            'Saldo atual após todas as receitas e descontos'
        ) : (
            'Saldo após subtrair despesas das receitas'
        )}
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
 * Microcopy com interpretação financeira quando há dados suficientes
 */
export function StatsGrid({ salario, totalFixos, rendaTotal, gastoMedio, totalExpenses, saldo }) {
  // Calcular percentual de saldos relativos quando houver dados
  const hasEntries = salario && salario > 0;
  const hasExpenses = totalExpenses || totalFixos && totalFixos > 0;
  const saldoPercent = hasEntries ? ((salario - (totalExpenses || 0)) / salario) * 100 : null;

  const stats = [
    {
      label: "Entradas",
      value: salario,
      Icon: TrendingUp,
      tone: "positive",
      // Microcopy: indicar participação no saldo
      description: hasEntries 
        ? `R$ ${formatCurrency(salario)} · ${salario > 0 ? '+' : ''}${((salario / (salario || 1)) * 100).toFixed(0)}% do fluxo`
        : 'Receita total do mês',
    },
    {
      label: "Saídas",
      value: -Math.abs(totalExpenses || totalFixos),
      Icon: TrendingDown,
      tone: "negative",
      // Microcopy: indicar impacto no saldo
      description: hasExpenses 
        ? `R$ ${formatCurrency(totalExpenses || totalFixos)} · Impacta${salario > 0 ? ' ' + ((Math.abs(totalExpenses || totalFixos) / salario) * 100).toFixed(0) + '% do saldo' : ''}`
        : 'Despesas totais do mês',
    },
    {
      label: "Saldo",
      value: saldo,
      Icon: Wallet,
      tone: saldo >= 0 ? "positive" : "negative",
      // Microcopy: saldo como protagonista com status
      description: saldo >= 0 
        ? `Saldo positivo de ${formatCurrency(saldo)}`
        : `Ajuste necessário de ${formatCurrency(Math.abs(saldo))}`,
    },
    {
      label: "Gasto médio",
      value: gastoMedio,
      Icon: TrendingDown,
      tone: "negative",
      description: gastoMedio != null ? 'Por mês' : undefined,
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
        // Filtrar stats sem descrição quando não houver dados relevantes
        const shouldShow = stat.value != null && stat.value !== 0;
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
 */
export function CategoryDistribution({ categories }) {
  if (!categories || categories.length === 0) {
    return null;
  }

  const ranked = [...categories].sort((a, b) => Number(b.gasto) - Number(a.gasto));
  const topIds = new Set(ranked.slice(0, 3).map((category) => category.id));
  const maxValue = Math.max(...categories.map((c) => Number(c.gasto) || 0));
  const total = categories.reduce((sum, category) => sum + (Number(category.gasto) || 0), 0);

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
                    style={{ backgroundColor: category.cor }}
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
                    backgroundColor: category.cor,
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
