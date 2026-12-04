import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import { EmptyState, Notice, ProductCard, Stepper } from '../../components/ui.jsx';
import { lineTotal, useStore } from '../../context/StoreContext.jsx';
import { currency } from '../../lib/constants.js';
import useQuickAdd from '../../hooks/useQuickAdd.js';

export function OrderSummary({ deliveryFee, showDelivery = true }) {
  const { totals } = useStore();
  const total = totals.subtotal - totals.discount + (deliveryFee || 0);
  return (
    <dl className="summary">
      <div><dt>المجموع الفرعي</dt><dd>{currency(totals.subtotal)}</dd></div>
      {totals.discount > 0 && <div className="success"><dt>خصم الكوبون</dt><dd>− {currency(totals.discount)}</dd></div>}
      {showDelivery && (
        <div><dt>رسوم التوصيل</dt><dd>{deliveryFee === null ? 'تتحدد حسب المنطقة' : currency(deliveryFee)}</dd></div>
      )}
      <div className="summary__total"><dt>الإجمالي</dt><dd>{currency(total)}</dd></div>
    </dl>
  );
}

export function CouponBox() {
  const { coupon, applyCoupon, removeCoupon } = useStore();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const apply = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { await applyCoupon(code.trim()); setError(''); setCode(''); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  if (coupon) {
    return (
      <div className="coupon-applied">
        <Icon name="tag" size={18} />
        <span className="grow">كوبون <strong className="ltr">{coupon.code}</strong> اتطبّق · وفّرت {currency(coupon.discount)}</span>
        <button type="button" className="btn btn--ghost btn--sm" onClick={removeCoupon}>شيل</button>
      </div>
    );
  }
  return (
    <form className={`field ${error ? 'has-error' : ''}`} onSubmit={apply}>
      <label htmlFor="coupon">كود الخصم</label>
      <div className="row gap-sm">
        <input id="coupon" className="input" value={code} onChange={(e) => setCode(e.target.value)} placeholder="اكتب الكود هنا" autoComplete="off" />
        <button type="submit" className="btn btn--dark" disabled={!code.trim() || busy}>{busy ? '…' : 'تطبيق'}</button>
      </div>
      {error && <span className="field-error" role="alert">{error}</span>}
    </form>
  );
}

export default function Cart() {
  const { cart, updateQty, removeLine, orderingOpen, ordering, getProduct, totals } = useStore();
  const navigate = useNavigate();
  const quickAdd = useQuickAdd();
  const suggestions = ['fries-cheddar', 'rizo-mokashkash', 'v-cola', 'onion-rings'].map(getProduct).filter((p) => p && !p.soldOut && !cart.some((l) => l.productId === p.id)).slice(0, 3);
  const belowMin = ordering.minOrder > 0 && totals.subtotal < ordering.minOrder;

  if (!cart.length) {
    return (
      <div className="container">
        <EmptyState icon="bag" title="السلة فاضية" text="لسه ما اخترتش أكلك — المنيو مستنيك." action={<Link to="/menu" className="btn btn--primary btn--lg">تصفح المنيو</Link>} />
      </div>
    );
  }

  return (
    <div className="container page-pad">
      <div className="page-title row between">
        <h1 className="display-m">السلة</h1>
        <Link to="/menu" className="btn btn--ghost"><Icon name="plus" />أضف أصناف تانية</Link>
      </div>

      <div className="two-col">
        <div className="stack gap-xl">
          <ul className="card cart-lines">
            {cart.map((l) => (
              <li key={l.key} className="cart-line">
                <div className="cart-line__img">{l.image ? <img src={l.image} alt="" width="96" height="96" /> : <Icon name="image" />}</div>
                <div className="grow stack gap-xs">
                  <div className="row between gap-md">
                    <h2 className="label-l">{l.name}{l.sizeLabel && <span className="subtle body-s"> · {l.sizeLabel}</span>}</h2>
                    <strong className="price-m">{currency(lineTotal(l))}</strong>
                  </div>
                  {!!l.options?.length && <p className="body-s muted">{l.options.map((o) => o.label).join(' · ')}</p>}
                  {l.note && <p className="body-s subtle">“{l.note}”</p>}
                  <div className="row between gap-md" style={{ marginTop: 6 }}>
                    <button type="button" className="row gap-xs body-s danger" onClick={() => removeLine(l.key)}><Icon name="trash" size={16} />حذف</button>
                    <Stepper value={l.qty} onChange={(v) => updateQty(l.key, v)} min={1} size="sm" />
                  </div>
                </div>
              </li>
            ))}
          </ul>

          {suggestions.length > 0 && (
            <section className="stack gap-md">
              <h2 className="h3">ممكن يعجبك كمان</h2>
              <div className="product-grid product-grid--3">
                {suggestions.map((p) => <ProductCard key={p.id} product={p} onAdd={quickAdd} />)}
              </div>
            </section>
          )}
        </div>

        <aside className="card card-pad stack gap-lg sticky-aside">
          <h2 className="h3">ملخص الطلب</h2>
          <CouponBox />
          <hr className="divider" />
          <OrderSummary deliveryFee={null} />
          {!orderingOpen && <Notice tone="warning" icon="clock">{ordering.reason || 'الطلب أونلاين متوقف مؤقتًا'} — السلة محفوظة لحد ما نفتح.</Notice>}
          {belowMin && <Notice tone="info" icon="info">الحد الأدنى للطلب {currency(ordering.minOrder)} — فاضلك {currency(ordering.minOrder - totals.subtotal)}.</Notice>}
          <button type="button" className="btn btn--primary btn--lg btn--block" disabled={!orderingOpen || belowMin} onClick={() => navigate('/checkout')}>
            كمّل الطلب
          </button>
          <p className="caption text-center">رسوم التوصيل بتظهر في الخطوة الجاية حسب منطقتك.</p>
        </aside>
      </div>
    </div>
  );
}
