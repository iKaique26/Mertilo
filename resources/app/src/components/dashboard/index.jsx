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
  Minus,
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
// SEU SALDO 
// ============================================================

/**
 * Resumo patrimonial compacto: identificação, título, descrição, valor e
 * indicador de situação. Dimensões e cores ficam em dashboard.css; o estado
 * (positivo/negativo/zerado) é expresso por um modificador de classe.
 */
export function HeroCard({ saldo }) {
  const value = Number(saldo) || 0;
  const status = value > 0 ? 'positive' : value < 0 ? 'negative' : 'zero';

  const STATUS = {
    positive: { label: 'Saldo positivo', Icon: TrendingUp },
    negative: { label: 'Saldo negativo', Icon: TrendingDown },
    zero: { label: 'Saldo zerado', Icon: Minus },
  };
  const { label, Icon } = STATUS[status];

  return (
    <section className={`hero-card hero-card--${status}`}>
      <p className="eyebrow">Seu patrimônio</p>
      <h2>Saldo total</h2>
      <p className="hero-description">Saldo atual após todas as receitas e despesas</p>
      <div className="hero-balance">
        <div className="hero-amount">{formatCurrency(value)}</div>
        <div className="hero-trend">
          <Icon size={16} aria-hidden="true" />
          <span>{label}</span>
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
export function StatsGrid({ salario, rendaTotal, gastoMedio, totalExpenses, saldo }) {
  /* Verificar disponibilidade de dados — zero é valor válido; apenas null/undefined são "sem dado".
     O valor numérico original é preservado (nenhuma conversão para string). */
  const isPresent = (value) => value !== null && value !== undefined;
  const hasEntries = isPresent(salario);
  const hasExpenses = isPresent(totalExpenses);
  const hasSaldo = isPresent(saldo);

  const stats = [
    {
      label: "Entradas",
      value: salario,
      Icon: TrendingUp,
      tone: "positive",
      // Microcopy: entradas efetivamente recebidas, nunca confundir com despesa
      description: hasEntries
        ? `Entradas realizadas: ${formatCurrency(salario)}`
        : 'Sem movimentações de receita',
    },
    {
      label: "Saídas",
      value: isPresent(totalExpenses) ? -Math.abs(totalExpenses) : null,
      Icon: TrendingDown,
      tone: "negative",
      // Microcopy: saídas efetivamente realizadas (contas pendentes não entram)
      description: hasExpenses
        ? `Saídas realizadas: ${formatCurrency(totalExpenses)}`
        : 'Sem movimentações de despesa',
    },
    {
      label: "Saldo",
      value: saldo,
      Icon: Wallet,
      tone: hasSaldo && saldo >= 0 ? "positive" : hasSaldo && saldo < 0 ? "negative" : "zero",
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
      tone: isPresent(gastoMedio) && gastoMedio >= 0 ? "positive" : isPresent(gastoMedio) && gastoMedio < 0 ? "negative" : "neutral",
      // Microcopy: média mensal, apenas informativa
      description: isPresent(gastoMedio) ? 'Valor médio por mês' : undefined,
    },
  ];

  return (
    <section className="stats-grid"
         style={{
           background: 'var(--color-bg-secondary)',
           borderRadius: 'var(--radius-md)',
           border: '1px solid var(--color-border)',
           // Grid: colunas definidas em dashboard.css (2 colunas; 1 em telas muito estreitas)
           display: 'grid',
           gap: '1rem'
         }}>
      {stats.map((stat) => {
        // Apenas ocultar quando value for null/undefined (dado indisponível)
        // Valor zero é informação válida e deve ser apresentado
        const shouldShow = isPresent(stat.value);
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
  const maxValue = Math.max(...categories.map((c) => Number(c.gasto) || 0));
  const total = categories.reduce((sum, category) => sum + (Number(category.gasto) || 0), 0);

  /* Cor da barra/swatch: a cor cadastrada na própria categoria tem prioridade.
     Categorias sem cor usam o cinza neutro da paleta do Dashboard (nunca uma cor
     inventada). Recebe a categoria do item, não apenas o gasto. */
  const getBarColor = (category) => category?.cor || 'var(--dashboard-text-muted)';

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h3>Gastos por categoria</h3>
          <small>Acumulado das saídas registradas</small>
        </div>
      </div>

      <div className="category-list">
        {ranked.map((category, rankIndex) => {
          const gasto = Number(category.gasto) || 0;
          const percentage = maxValue ? (gasto / maxValue) * 100 : 0;
          const share = total ? (gasto / total) * 100 : 0;
          /* Top 3 pela posição no ranking (não depende de `id` existir) */
          const isTop = rankIndex < 3;
          const nome = category.nome || 'Sem nome';
          const barColor = getBarColor(category);

          return (
            <div key={category.id ?? `${nome}-${rankIndex}`} className={`category-row ${isTop ? 'category-row-top' : ''}`}>
              {isTop && <span className="category-rank">Top {rankIndex + 1}</span>}
              <div className="category-info">
                <div className="category-label">
                  <span
                    className="swatch"
                    style={{ backgroundColor: barColor }}
                    aria-label={`Cor ${nome}`}
                  />
                  <strong>{nome}</strong>
                </div>
                <small>{gasto ? formatCurrency(gasto) : "R$ 0,00"} · {share.toFixed(1)}%</small>
              </div>
              <div className="category-progress-wrap">
                <div
                  className="category-progress"
                  style={{
                    width: `${percentage}%`,
                    backgroundColor: barColor,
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

  const pendentes = accounts.filter((acc) => acc.status !== 'paga');
  const totalPendente = pendentes.reduce((sum, acc) => sum + (Number(acc.valor) || 0), 0);

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h3>Suas contas</h3>
          <small>
            {pendentes.length} pendente{pendentes.length !== 1 ? 's' : ''} de {accounts.length}
          </small>
        </div>
        <div className="panel-header-right">
          <strong>{formatCurrency(totalPendente)}</strong>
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
              <span className={`pill ${account.status === 'paga' ? 'active' : ''}`}>
                {account.status === 'paga' ? 'Paga' : 'Pendente'}
              </span>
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
// PENDING BILLS
// ============================================================

/**
 * Aviso de contas pendentes: compromissos futuros exibidos à parte.
 * Não alteram saldo nem saídas; só viram saída quando o pagamento é registrado.
 */
export function PendingBills({ total, quantidade }) {
  if (!(Number(quantidade) > 0)) {
    return null;
  }

  return (
    <div className="expense-highlight pending-bills" role="note">
      <strong className="expense-highlight__title">
        {quantidade} conta{quantidade !== 1 ? 's' : ''} a pagar
      </strong>
      <div className="expense-highlight__figures">
        <strong className="expense-highlight__value">{formatCurrency(total)}</strong>
        <span className="expense-highlight__share">Ainda não descontado do saldo</span>
      </div>
    </div>
  );
}

// ============================================================
// HISTORY PANEL
// ============================================================

const formatMonth = (mes) => {
  const match = /^(\d{4})-(\d{2})/.exec(String(mes ?? ''));
  return match ? `${match[2]}/${match[1]}` : 'Período indefinido';
};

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
        {history.slice(0, 5).map((entry, index) => {
          // O histórico real (MonthlyHistory) traz `mes`, `criadoEm` e `saldoDisponivel`;
          // `categoria`, `data` e `valor` continuam aceitos para entradas no formato antigo.
          const title = entry.categoria ?? formatMonth(entry.mes);
          const rawDate = entry.data ?? entry.criadoEm;
          const parsedDate = rawDate ? new Date(rawDate) : null;
          const amount = Number(entry.valor ?? entry.saldoDisponivel ?? 0);
          return (
            <div key={entry.id ?? entry.mes ?? `${entry.criadoEm ?? 'sem-data'}-${index}`} className="history-row">
              <div>
                <strong>{title}</strong>
                {parsedDate && !Number.isNaN(parsedDate.getTime()) && (
                  <small>{parsedDate.toLocaleDateString("pt-BR")}</small>
                )}
              </div>
              <div className="history-metrics">
                <strong className={amount > 0 ? "positive" : "negative"}>
                  {amount > 0 ? "+" : ""}
                  {formatCurrency(amount)}
                </strong>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
