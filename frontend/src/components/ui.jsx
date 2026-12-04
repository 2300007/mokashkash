import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';
import { BADGES, ORDER_STATUSES, basePrice, currency } from '../lib/constants.js';
import { useStore } from '../context/StoreContext.jsx';

export function Logo({ size = 56, className = '' }) {
  return (
    <Link to="/" className={`logo ${className}`} aria-label="مكشكش — الرئيسية">
      <img src="/images/logo.png" alt="مكشكش" width={size} height={size} style={{ width: size, height: 'auto' }} />
    </Link>
  );
}

export function Badge({ type }) {
  const b = BADGES[type];
  if (!b) return null;
  return (
    <span className={`badge ${b.cls}`}>
      <Icon name={b.icon} />
      {b.label}
    </span>
  );
}

export function DemoTag({ children = 'بيانات تجريبية' }) {
  return <span className="demo-tag">{children}</span>;
}

export function PhaseTag({ children = 'Phase 2 · قريبًا' }) {
  return <span className="badge phase-tag">{children}</span>;
}

export function Status({ status }) {
  const s = ORDER_STATUSES[status];
  if (!s) return null;
  return <span className={`status ${s.cls}`}>{s.label}</span>;
}

export function OrderNo({ id, prefix = 'طلب' }) {
  // ‎#MK-2048 جوه نص عربي — نعزله عشان علامة # ماتنطش
  return (
    <>
      {prefix} <span className="ltr">#{id}</span>
    </>
  );
}

export function Price({ value, className = '' }) {
  return <span className={className}>{currency(value)}</span>;
}

export function Stepper({ value, onChange, min = 0, max = 50, size }) {
  return (
    <div className={`stepper ${size === 'sm' ? 'stepper--sm' : ''}`} role="group" aria-label="الكمية">
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="قلل الكمية">
        <Icon name="minus" />
      </button>
      <output aria-live="polite">{value}</output>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="زوّد الكمية">
        <Icon name="plus" />
      </button>
    </div>
  );
}

export function ProductCard({ product, layout = 'grid', onAdd }) {
  const soldOut = product.soldOut;
  return (
    <article className={`product-card ${layout === 'list' ? 'product-card--list' : ''} ${soldOut ? 'is-soldout' : ''}`}>
      <div className="pc-media">
        {product.image ? (
          <img src={product.image} alt={product.name} loading="lazy" width="400" height="300" />
        ) : (
          <div className="pc-placeholder"><Icon name="image" /></div>
        )}
        {soldOut ? (
          <span className="pc-badge badge badge--muted">مش متاح دلوقتي</span>
        ) : (
          product.badge && <span className="pc-badge"><Badge type={product.badge} /></span>
        )}
      </div>
      <div className="pc-body">
        <h3 className="pc-name">
          <Link to={`/product/${product.id}`} className="pc-link">{product.name}</Link>
        </h3>
        <p className="pc-desc">{product.desc}</p>
        <div className="pc-foot">
          <span className="pc-price">
            {product.sizes.length > 1 && <small>من</small>}
            {currency(basePrice(product))}
          </span>
          <button
            type="button"
            className="pc-add"
            disabled={soldOut}
            onClick={() => onAdd?.(product)}
            aria-label={soldOut ? `${product.name} مش متاح` : `أضف ${product.name}`}
          >
            <Icon name="plus" />
          </button>
        </div>
      </div>
    </article>
  );
}

export function EmptyState({ icon = 'bag', title, text, action }) {
  return (
    <div className="state">
      <div className="state-icon"><Icon name={icon} /></div>
      <h2 className="h3">{title}</h2>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

export function Notice({ tone = 'info', icon = 'info', children }) {
  return (
    <div className={`notice notice--${tone}`} role={tone === 'danger' ? 'alert' : undefined}>
      <Icon name={icon} />
      <div>{children}</div>
    </div>
  );
}

export function StarsInput({ value, onChange, size, label }) {
  const words = ['', 'وحش', 'مش أحسن حاجة', 'كويس', 'حلو', 'تحفة'];
  return (
    <div className="stack gap-xs" style={{ alignItems: 'center' }}>
      <div className={`stars ${size === 'sm' ? 'stars--sm' : ''}`} role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} من 5`}
            className={n <= value ? 'on' : ''}
            onClick={() => onChange(n)}
          >
            <Icon name={n <= value ? 'starFill' : 'star'} />
          </button>
        ))}
      </div>
      {size !== 'sm' && <span className="label-m subtle" aria-live="polite">{words[value] || 'اختار من 1 لـ 5'}</span>}
    </div>
  );
}

export function Toast() {
  const { toast } = useStore();
  if (!toast) return null;
  return (
    <div className="toast-wrap" role="status" aria-live="polite">
      <div className="toast"><Icon name="check" />{toast}</div>
    </div>
  );
}

export function Toggle({ checked, onChange, label, disabled }) {
  return (
    <button type="button" role="switch" aria-checked={!!checked} aria-label={label} className="toggle" disabled={disabled} onClick={() => onChange(!checked)} />
  );
}

export function Loading({ label = 'جاري التحميل…' }) {
  return (
    <div className="loading-block" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span className="body-s muted">{label}</span>
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="state">
      <div className="state-icon"><Icon name="alert" /></div>
      <h2 className="h3">{error?.status === 404 ? 'مش لاقيين اللي بتدور عليه' : 'حصلت مشكلة'}</h2>
      <p>{error?.message || 'جرّب تاني'}</p>
      {onRetry && <button type="button" className="btn btn--primary" onClick={() => onRetry()}><Icon name="refresh" />جرّب تاني</button>}
    </div>
  );
}

export function OptionRow({ type = 'radio', checked, onChange, label, price, disabled, note, name }) {
  return (
    <label className={`option ${type === 'checkbox' ? 'checkbox' : ''} ${checked ? 'is-checked' : ''} ${disabled ? 'is-disabled' : ''}`}>
      <input type={type} name={name} checked={checked} disabled={disabled} onChange={onChange} />
      <span className="mark"><Icon name="check" strokeWidth={3} /></span>
      <span className="option-label">{label}{note && <span className="badge badge--muted" style={{ marginInlineStart: 8 }}>{note}</span>}</span>
      {price !== undefined && price !== null && <span className="option-price">{price > 0 ? `+ ${currency(price)}` : price === 0 ? '' : ''}</span>}
    </label>
  );
}
