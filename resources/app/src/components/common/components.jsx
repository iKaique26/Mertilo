/**
 * Button Component - Botão reutilizável com variantes
 * Variantes: primary, secondary, ghost, danger
 * Tamanhos: sm, md, lg
 * Aplica identidade visual Mertilo: roxo #8B5CF6 como primary
 */

import React from 'react';

export function Button({
  children,
  onClick,
  className = '',
  variant = 'primary',
  size = 'md',
  icon: Icon,
  disabled = false,
  type = 'button',
  ariaLabel,
  ...props
}) {
  const baseClass = 'btn';
  const variantClass = `btn-${variant}`;
  const sizeClass = `btn-${size}`;
  const disabledClass = disabled ? 'btn-disabled' : '';

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${baseClass} ${variantClass} ${sizeClass} ${disabledClass} ${className}`.trim()}
      aria-label={ariaLabel}
      style={{
        borderColor: variant === 'primary' ? 'var(--color-primary)' : 'var(--color-border)',
        color: variant === 'primary' ? 'var(--color-primary)' : 'var(--color-text-primary)',
      }}
      {...props}
    >
      {Icon && <span className="btn-icon"><Icon size={18} strokeWidth={2} style={{ color: variant === 'primary' ? 'var(--color-primary)' : undefined }} /></span>}
      {children}
    </button>
  );
}

/**
 * Input Component - Campo de texto reutilizável
 * Aplica identidade visual Mertilo: hierarquia clara, contraste adequado
 */
export function Input({
  type = 'text',
  placeholder,
  value,
  onChange,
  disabled = false,
  error,
  label,
  icon: Icon,
  className = '',
  ...props
}) {
  return (
    <div className="input-wrapper" style={{ width: '100%' }}>
      {label && <label className="input-label" style={{ color: 'var(--color-text-primary)', fontSize: '0.875rem' }}> {label}</label>}
      <div className="input-container" style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)' }}>
        {Icon && <span className="input-icon"><Icon size={18} strokeWidth={2} style={{ color: 'var(--color-text-secondary)' }} /></span>}
        <input
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          disabled={disabled}
          className={`input ${error ? 'input-error' : ''} ${Icon ? 'input-with-icon' : ''} ${className}`.trim()}
          style={{
            border: 'none',
            background: 'transparent',
            color: 'var(--color-text-primary)',
            fontFamily: 'inherit',
            fontSize: '0.875rem',
          }}
          aria-invalid={error ? 'true' : 'false'}
          {...props}
        />
      </div>
      {error && <small className="input-error-text" style={{ color: 'var(--color-danger)' }> {error}</small>}
    </div>
  );
}

/**
 * Card Component - Cartão reutilizável
 * Aplica identidade visual Mertilo: fundo secundário, border consistente
 */
export function Card({
  children,
  className = '',
  header,
  footer,
  variant = 'default',
  onClick,
  ...props
}) {
  return (
    <div
      className={`card card-${variant} ${onClick ? 'card-interactive' : ''} ${className}`.trim()}
      style={{
        background: 'var(--color-bg-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-md)',
      }}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      {...props}
    >
      {header && <div className="card-header" style={{ color: 'var(--color-text-primary)', marginBottom: '0.75rem', fontSize: '0.875rem' }}>{header}</div>}
      <div className="card-body" style={{ padding: '1rem' }}>{children}</div>
      {footer && <div className="card-footer" style={{ borderTop: '1px solid var(--color-border)', paddingTop: '0.75rem', color: 'var(--color-text-secondary)' }}>{footer}</div>}
    </div>
  );
}

/**
 * Badge Component - Etiqueta/rótulo
 * Aplica identidade visual Mertilo: cores consistentes com o design system
 */
export function Badge({
  children,
  variant = 'default',
  size = 'md',
  className = '',
  ...props
}) {
  const variantStyles = {
    default: 'background: var(--color-bg-secondary); color: var(--color-text-primary)',
    primary: 'background: var(--color-primary); color: white',
    secondary: 'background: var(--color-bg-surface); color: var(--color-text-primary)',
    success: 'background: var(--color-success); color: white',
    danger: 'background: var(--color-danger); color: white',
  };
  const style = variantStyles[variant] || variantStyles.default;

  return (
    <span
      className={`badge badge-${variant} badge-${size} ${className}`.trim()}
      style={style}
      {...props}
    >
      {children}
    </span>
  );
}

/**
 * Modal Component - Modal simples
 * Aplica identidade visual Mertilo: sobreposição escura, contraste adequado
 */
export function Modal({
  isOpen,
  onClose,
  title,
  children,
  footer,
  size = 'md',
}) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose} role="presentation"
         style={{
           position: 'fixed',
           inset: 0,
           background: 'rgba(7, 17, 31, 0.8)',
           backdropFilter: 'blur(4px)',
           display: 'flex',
           alignItems: 'center',
           justifyContent: 'center',
         }}>
      <div
        className={`modal modal-${size}`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        style={{
          background: 'var(--color-bg-surface-strong)',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-md)',
          width: '90%',
          maxWidth: '420px',
          maxHeight: '90vh',
          overflow: 'auto',
          outline: 'none',
        }}>
        <div className="modal-header" style={{ borderBottom: '1px solid var(--color-border)', padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 id="modal-title" style={{ color: 'var(--color-text-primary)', fontSize: '1rem' }}>{title}</h2>
          <button
            className="modal-close"
            onClick={onClose}
            aria-label="Fechar modal"
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--color-text-muted)',
              fontSize: '1.5rem',
              cursor: 'pointer',
            }}
          >
            ✕
          </button>
        </div>
        <div className="modal-body" style={{ padding: '1rem', color: 'var(--color-text-primary)' }}>{children}</div>
        {footer && <div className="modal-footer" style={{ borderTop: '1px solid var(--color-border)', padding: '0.75rem', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>{footer}</div>}
      </div>
    </div>
  );
}

/**
 * Toast Component - Notificação temporária
 * Aplica identidade visual Mertilo: toast discreto com cor apropriada
 */
export function Toast({
  message,
  type = 'info',
  onClose,
}) {
  React.useEffect(() => {
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const typeStyles = {
    info: 'background: var(--color-bg-secondary); color: var(--color-text-primary); border-radius: var(--radius-sm);',
    success: 'background: var(--color-success); color: white; border-radius: var(--radius-sm);',
    danger: 'background: var(--color-danger); color: white; border-radius: var(--radius-sm);',
    warning: 'background: var(--color-warning); color: var(--color-text-primary); border-radius: var(--radius-sm);',
  };

  const style = typeStyles[type] || typeStyles.info;

  return (
    <div className={`toast toast-${type}`} role="alert" style={style}>
      {message}
    </div>
  );
}
