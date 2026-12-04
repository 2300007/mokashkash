import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import { EmptyState, Notice, OptionRow } from '../../components/ui.jsx';
import { lineTotal, useStore } from '../../context/StoreContext.jsx';
import { RESTAURANT, SETTINGS, currency } from '../../data/restaurant.js';
import { OrderSummary } from './Cart.jsx';

const SAVED_KEY = 'mk_guest_details_v1';
const PHONE_RE = /^01[0125][0-9]{8}$/;

function F({ id, label, optional, children, helper, error }) {
  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      <label htmlFor={id}>{label}{optional && <span className="optional"> (اختياري)</span>}</label>
      {children}
      {error ? <span className="field-error" role="alert">{error}</span> : helper && <span className="field-helper">{helper}</span>}
    </div>
  );
}

export default function Checkout() {
  const { cart, totals, placeOrder, orderingOpen } = useStore();
  const navigate = useNavigate();
  const saved = (() => { try { return JSON.parse(localStorage.getItem(SAVED_KEY)) || {}; } catch { return {}; } })();

  const [mode, setMode] = useState('delivery');
  const [form, setForm] = useState({
    name: saved.name || '', phone: saved.phone || '', area: saved.area || '', address: saved.address || '', landmark: saved.landmark || '', notes: '',
  });
  const [remember, setRemember] = useState(Boolean(saved.name));
  const [payment, setPayment] = useState('cash');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  if (!cart.length) {
    return <div className="container"><EmptyState icon="bag" title="السلة فاضية" text="ضيف أصناف الأول وبعدين كمّل الطلب." action={<Link to="/menu" className="btn btn--primary">تصفح المنيو</Link>} /></div>;
  }

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const outOfZone = mode === 'delivery' && form.area === 'other';
  const deliveryFee = mode === 'delivery' ? SETTINGS.deliveryFee : 0;
  const total = totals.subtotal - totals.discount + deliveryFee;

  const validate = () => {
    const e = {};
    if (form.name.trim().length < 2) e.name = 'اكتب اسمك عشان نعرف الطلب لمين';
    const phone = form.phone.replace(/\s|-/g, '');
    if (!PHONE_RE.test(phone)) e.phone = 'رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 010 / 011 / 012 / 015';
    if (mode === 'delivery') {
      if (!form.area) e.area = 'اختار منطقتك';
      if (form.address.trim().length < 6) e.address = 'العنوان مطلوب عشان نوصلك';
    }
    return e;
  };

  const submit = (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      document.querySelector('.has-error input, .has-error select')?.focus();
      return;
    }
    if (outOfZone) return;
    if (remember) localStorage.setItem(SAVED_KEY, JSON.stringify({ name: form.name, phone: form.phone, area: form.area, address: form.address, landmark: form.landmark }));
    else localStorage.removeItem(SAVED_KEY);
    setSubmitting(true);
    // ⚠️ هنا المفروض POST /api/orders — دلوقتي بنحفظ الطلب في المتصفح للعرض
    setTimeout(() => {
      const order = placeOrder({ mode, customer: { name: form.name.trim(), phone: form.phone }, address: mode === 'delivery' ? { area: form.area, text: form.address, landmark: form.landmark } : null, payment, notes: form.notes });
      navigate(`/order/${order.id}`);
    }, 700);
  };


  return (
    <form className="container page-pad" onSubmit={submit} noValidate>
      <div className="page-title"><h1 className="display-m">إتمام الطلب</h1></div>

      <div className="two-col">
        <div className="stack gap-xl">
          {/* Guest checkout */}
          <div className="guest-banner">
            <span className="guest-banner__icon"><Icon name="user" /></span>
            <div className="grow">
              <strong>مش محتاج تعمل حساب</strong>
              <p className="body-s">اكتب اسمك ورقم موبايلك وعنوانك وكمّل طلبك على طول — هنكلمك على الرقم ده بخصوص الطلب بس.</p>
            </div>
            <Link to="/login" className="label-m brand">عندك حساب؟ سجّل دخول</Link>
          </div>

          {!orderingOpen && <Notice tone="warning" icon="clock">الطلب أونلاين متوقف مؤقتًا دلوقتي. تقدر تكلمنا على <span className="ltr">{RESTAURANT.phones[0]}</span>.</Notice>}

          {/* Step 1 */}
          <section className="card card-pad stack gap-lg">
            <h2 className="step-title"><span>1</span>طريقة الاستلام</h2>
            <div className="tabs" role="tablist">
              <button type="button" role="tab" aria-selected={mode === 'delivery'} onClick={() => setMode('delivery')}><Icon name="bike" />توصيل</button>
              <button type="button" role="tab" aria-selected={mode === 'pickup'} onClick={() => setMode('pickup')}><Icon name="store" />استلام من الفرع</button>
            </div>
            {mode === 'pickup' && <Notice tone="info" icon="pin">هتستلم من {RESTAURANT.branch.name} — {RESTAURANT.branch.address}</Notice>}
          </section>

          {/* Step 2 */}
          <section className="card card-pad stack gap-lg">
            <h2 className="step-title"><span>2</span>بياناتك{mode === 'delivery' && ' وعنوان التوصيل'}</h2>
            <div className="form-grid">
              <F id="name" error={errors.name} label="الاسم">
                <input id="name" className="input" value={form.name} onChange={set('name')} autoComplete="name" placeholder="اسمك" />
              </F>
              <F id="phone" error={errors.phone} label="رقم الموبايل" helper="هنكلمك على الرقم ده لو احتجنا">
                <input id="phone" className="input ltr-input" value={form.phone} onChange={set('phone')} inputMode="tel" autoComplete="tel" placeholder="01X XXXX XXXX" dir="ltr" />
              </F>
              {mode === 'delivery' && (
                <>
                  <F id="area" error={errors.area} label="المنطقة">
                    <select id="area" className="select" value={form.area} onChange={set('area')}>
                      <option value="">اختار المنطقة</option>
                      {SETTINGS.deliveryZones.map((z) => <option key={z} value={z}>{z}</option>)}
                      <option value="other">منطقة تانية</option>
                    </select>
                  </F>
                  <F id="landmark" error={errors.landmark} label="علامة مميزة" optional>
                    <input id="landmark" className="input" value={form.landmark} onChange={set('landmark')} placeholder="جنب صيدلية …" />
                  </F>
                  <div className="form-grid__full">
                    <F id="address" error={errors.address} label="العنوان بالتفصيل">
                      <input id="address" className="input" value={form.address} onChange={set('address')} autoComplete="street-address" placeholder="الشارع، رقم العمارة، الدور، الشقة" />
                    </F>
                  </div>
                </>
              )}
            </div>
            {outOfZone && (
              <Notice tone="danger" icon="pin">
                للأسف منطقتك لسه برّه نطاق التوصيل. تقدر تختار <button type="button" className="link-btn" onClick={() => setMode('pickup')}>استلام من الفرع</button> أو تكلمنا على <span className="ltr">{RESTAURANT.phones[0]}</span>.
              </Notice>
            )}
            <OptionRow type="checkbox" checked={remember} onChange={() => setRemember(!remember)} label="احفظ بياناتي على الجهاز ده للطلب الجاي (اختياري)" />
          </section>

          {/* Step 3 */}
          <section className="card card-pad stack gap-md">
            <h2 className="step-title"><span>3</span>طريقة الدفع</h2>
            {Object.entries(SETTINGS.payments).map(([k, p]) => (
              <OptionRow key={k} name="payment" checked={payment === k} disabled={!p.enabled} onChange={() => setPayment(k)} label={p.label} note={p.note} />
            ))}
            <p className="caption">الدفع أونلاين محتاج ربط ببوابة دفع — هيتفعّل قريبًا.</p>
          </section>

          <section className="card card-pad">
            <div className="field">
              <label htmlFor="notes">ملاحظات للطلب <span className="optional">(اختياري)</span></label>
              <textarea id="notes" className="textarea" value={form.notes} onChange={set('notes')} placeholder="مثلًا: رن الجرس مرتين" />
            </div>
          </section>
        </div>

        <aside className="card card-pad stack gap-lg sticky-aside">
          <h2 className="h3">ملخص الطلب</h2>
          <ul className="stack gap-sm">
            {cart.map((l) => (
              <li key={l.key} className="row gap-md">
                {l.image && <img src={l.image} alt="" width="48" height="48" className="thumb" />}
                <span className="grow body-s"><strong>{l.name}</strong>{l.sizeLabel && ` · ${l.sizeLabel}`} <span className="subtle">× {l.qty}</span></span>
                <span className="label-m">{currency(lineTotal(l))}</span>
              </li>
            ))}
          </ul>
          <hr className="divider" />
          <OrderSummary deliveryFee={mode === 'delivery' ? deliveryFee : 0} showDelivery={mode === 'delivery'} />
          {SETTINGS.deliveryFeeIsDemo && mode === 'delivery' && <p className="caption">رسوم التوصيل رقم تجريبي لحد ما صاحب المطعم يحدد الرسوم لكل منطقة.</p>}
          <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={!orderingOpen || submitting || outOfZone} aria-busy={submitting}>
            {submitting ? 'جاري إرسال الطلب…' : <>أكّد الطلب · {currency(total)}</>}
          </button>
          <p className="caption text-center">بالضغط على تأكيد الطلب انت موافق على <Link to="/terms" className="brand">الشروط وسياسة الاسترجاع</Link>.</p>
        </aside>
      </div>
    </form>
  );
}
