import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';

// Button
export function Button({
  children, variant = 'primary', size = 'md',
  loading, icon, fullWidth, className = '', ...props
}) {
  const base = `btn btn--${variant} btn--${size}${fullWidth ? ' btn--full' : ''}`;
  return (
    <button className={`${base} ${className}`} disabled={loading || props.disabled} {...props}>
      {loading ? <Loader2 size={16} className="spin" /> : icon}
      {children}
    </button>
  );
}

// Input
export const Input = forwardRef(function Input({
  label, error, hint, icon, className = '', ...props
}, ref) {
  return (
    <div className={`field ${className}`}>
      {label && <label className="field__label">{label}</label>}
      <div className="field__wrap">
        {icon && <span className="field__icon">{icon}</span>}
        <input
          ref={ref}
          className={`field__input${icon ? ' field__input--icon' : ''}${error ? ' field__input--error' : ''}`}
          {...props}
        />
      </div>
      {error && <span className="field__error">{error}</span>}
      {hint && !error && <span className="field__hint">{hint}</span>}
    </div>
  );
});

// Avatar
export function Avatar({ src, name, size = 40, className = '' }) {
  const initials = name
    ? name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
    : '?';

  const colors = [
    '#6C63FF', '#FF6B9D', '#10B981', '#F59E0B', '#3B82F6',
    '#8B5CF6', '#EC4899', '#14B8A6',
  ];
  const colorIndex = name
    ? name.charCodeAt(0) % colors.length
    : 0;

  return (
    <div
      className={`avatar ${className}`}
      style={{
        width: size, height: size,
        borderRadius: '50%',
        overflow: 'hidden',
        flexShrink: 0,
        background: colors[colorIndex],
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: '#fff',
        fontFamily: 'var(--font-display)',
        fontWeight: 700,
        fontSize: size * 0.38,
      }}
    >
      {src ? (
        <img src={src} alt={name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      ) : initials}
    </div>
  );
}

// Badge
export function Badge({ children, variant = 'default' }) {
  return <span className={`badge badge--${variant}`}>{children}</span>;
}

// Chip
export function Chip({ children, onClick, active, removable, onRemove }) {
  return (
    <span className={`chip${active ? ' chip--active' : ''}${onClick ? ' chip--clickable' : ''}`}
      onClick={onClick}>
      {children}
      {removable && <button className="chip__remove" onClick={e => { e.stopPropagation(); onRemove?.(); }}>×</button>}
    </span>
  );
}

// Spinner
export function Spinner({ size = 24 }) {
  return <Loader2 size={size} className="spin" color="var(--primary)" />;
}

// Empty state
export function Empty({ icon, title, description, action }) {
  return (
    <div className="empty">
      {icon && <div className="empty__icon">{icon}</div>}
      <h3 className="empty__title">{title}</h3>
      {description && <p className="empty__desc">{description}</p>}
      {action}
    </div>
  );
}

// Modal
export function Modal({ open, onClose, title, children, footer }) {
  if (!open) return null;
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal animate-scale-in" onClick={e => e.stopPropagation()}>
        <div className="modal__header">
          <h2 className="modal__title">{title}</h2>
          <button className="modal__close" onClick={onClose}>✕</button>
        </div>
        <div className="modal__body">{children}</div>
        {footer && <div className="modal__footer">{footer}</div>}
      </div>
    </div>
  );
}

// Toggle
export function Toggle({ checked, onChange, label }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} />
      <span className="toggle__track">
        <span className="toggle__thumb" />
      </span>
      {label && <span className="toggle__label">{label}</span>}
    </label>
  );
}
