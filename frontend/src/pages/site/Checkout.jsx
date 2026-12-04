import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import { EmptyState, Notice, OptionRow } from '../../components/ui.jsx';
import { lineTotal, useStore } from '../../context/StoreContext.jsx';
import { PHONE_RE, currency, normPhone, telHref } from '../../lib/constants.js';
import { OrderSummary } from './Cart.jsx';

const SAVED_KEY = 'mk_guest_details_v1';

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
  const { cart, totals, placeOrder, orderingOpen, ordering, restaurant: R, zones, payments, reloadBoot } = useStore();
  const navigate = useNavigate();
  const saved = (() => { try { return JSON.parse(localStorage.getItem(SAVED_KEY)) || {}; } catch { return {}; } })();

  const [mode, setMode] = useState('delivery');
  const [form, setForm] = useState({
    name: saved.name || '', phone: saved.phone || '',
    zoneId: zones.some((z) => String(z.id) === String(saved.zoneId)) ? String(saved.zoneId) : '',
    address: saved.address || '', landmark: saved.landmark || '', notes: '',
  });
  const [remember, setRemember] = useState(Boolean(saved.name));
  const [payment, setPayment] = useState('cash');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!cart.length) {
    return <div className="container"><EmptyState icon="bag" title="السلة فاضية" text="ضيف أصناف الأول وبعدين كمّل الطلب." action={<Link to="/menu" className="btn btn--primary">تصفح المنيو</Link>} /></div>;
  }

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const outOfZone = mode === 'delivery' && form.zoneId === 'other';
  const zone = zones.find((z) => String(z.id) === form.zoneId);
  const deliveryFee = mode === 'delivery' ? (zone ? zone.fee : null) : 0;
  const total = totals.subtotal - totals.discount + (deliveryFee || 0);

  const validate = () => {
    const e = {};
    if (form.name.trim().length < 2) e.name = 'اكتب اسمك عشان نعرف الطلب لمين';
    if (!PHONE_RE.test(normPhone(form.phone))) e.phone = 'رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 010 / 011 / 012 / 015';
    if (mode === 'delivery') {
      if (!form.zoneId) e.area = 'اختار منطقتك';
      if (form.address.trim().length < 6) e.address = 'العنوان مطلوب عشان نوصلك';
    }
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    setServerError('');
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      setTimeout(() => document.querySelector('.has-error input, .has-error select')?.focus(), 0);
      return;
    }
    if (outOfZone || submitting) return;
    if (remember) localStorage.setItem(SAVED_KEY, JSON.stringify({ name: form.name, phone: form.phone, zoneId: form.zoneId, address: form.address, landmark: form.landmark }));
    else localStorage.removeItem(SAVED_KEY);
    setSubmitting(true);
    try {
      const order = await placeOrder({
        name: form.name.trim(), phone: normPhone(form.phone), type: mode,
        zoneId: mode === 'delivery' ? Number(form.zoneId) : undefined,
        address: mode === 'delivery' ? form.address.trim() : undefined,
        landmark: mode === 'delivery' ? form.landmark.trim() : undefined,
        notes: form.notes.trim() || undefined, payment,
      });
      navigate(`/order/${order.token}`, { replace: true });
    } catch (err) {
      setSubmitting(false);
      if (err.data?.field) setErrors({ [err.data.field]: err.message });
      setServerError(err.message);
      if (err.status === 409 || err.status === 423) reloadBoot();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <form className="container page-pad" onSubmit={submit} noValidate>
      <div className="page-title"><h1 className="display-m">إتمام الطلب</h1></div>

      <div className="two-col">
        <div className="stack gap-xl">
          <div className="guest-banner">
            <span className="guest-banner__icon"><Icon name="user" /></span>
            <div className="grow">
              <strong>مش محتاج تعمل حساب</strong>
              <p className="body-s">اكتب اسمك ورقم موبايلك وعنوانك وكمّل طلبك على طول — هنكلمك على الرقم ده بخصوص الطلب بس.</p>
            </div>
          </div>

          {serverError && <Notice tone="danger" icon="alert">{serverError}</Notice>}
          {!orderingOpen && <Notice tone="warning" icon="clock">{ordering.reason || 'الطلب أونلاين متوقف مؤقتًا'}. {R.phones?.[0] && <>تقدر تكلمنا على <span className="ltr">{R.phones[0]}</span>.</>}</Notice>}

          <section className="card card-pad stack gap-lg">
            <h2 className="step-title"><span>1</span>طريقة الاستلام</h2>
            <div className="tabs" role="tablist">
              <button type="button" role="tab" aria-selected={mode === 'delivery'} onClick={() => setMode('delivery')}><Icon name="bike" />توصيل</button>
              <button type="button" role="tab" aria-selected={mode === 'pickup'} onClick={() => setMode('pickup')}><Icon name="store" />استلام من الفرع</button>
            </div>
            {mode === 'pickup' && <Notice tone="info" icon="pin">هتستلم من {R.branchName} — {R.address}</Notice>}
          </section>

          <section className="card card-pad stack gap-lg">
            <h2 className="step-title"><span>2</span>بياناتك{mode === 'delivery' && ' وعنوان التوصيل'}</h2>
            <div className="form-grid">
              <F id="name" error={errors.name} label="الاسم">
                <input id="name" className="input" value={form.name} onChange={set('name')} autoComplete="name" placeholder="اسمك" maxLength={60} />
              </F>
              <F id="phone" error={errors.phone} label="رقم الموبايل" helper="هنكلمك على الرقم ده لو احتجنا">
                <input id="phone" className="input ltr-input" value={form.phone} onChange={set('phone')} inputMode="tel" autoComplete="tel" placeholder="01X XXXX XXXX" dir="ltr" maxLength={16} />
              </F>
              {mode === 'delivery' && (
                <>
                  <F id="area" error={errors.area} label="المنطقة">
                    <select id="area" className="select" value={form.zoneId} onChange={set('zoneId')}>
                      <option value="">اختار المنطقة</option>
                      {zones.map((z) => <option key={z.id} value={z.id}>{z.name} — توصيل {currency(z.fee)}</option>)}
                      <option value="other">منطقة تانية</option>
                    </select>
                  </F>
                  <F id="landmark" label="علامة مميزة" optional>
                    <input id="landmark" className="input" value={form.landmark} onChange={set('landmark')} placeholder="جنب صيدلية …" maxLength={120} />
                  </F>
                  <div className="form-grid__full">
                    <F id="address" error={errors.address} label="العنوان بالتفصيل">
                      <input id="address" className="input" value={form.address} onChange={set('address')} autoComplete="street-address" placeholder="الشارع، رقم العمارة، الدور، الشقة" maxLength={200} />
                    </F>
                  </div>
                </>
              )}
            </div>
            {outOfZone && (
              <Notice tone="danger" icon="pin">
                للأسف منطقتك لسه برّه نطاق التوصيل. تقدر تختار <button type="button" className="link-btn" onClick={() => setMode('pickup')}>استلام من الفرع</button>{R.phones?.[0] && <> أو تكلمنا على <a className="ltr" href={telHref(R.phones[0])}>{R.phones[0]}</a></>}.
              </Notice>
            )}
            <OptionRow type="checkbox" checked={remember} onChange={() => setRemember(!remember)} label="احفظ بياناتي على الجهاز ده للطلب الجاي (اختياري)" />
          </section>

          <section className="card card-pad stack gap-md">
            <h2 className="step-title"><span>3</span>طريقة الدفع</h2>
            {Object.entries(payments).map(([k, p]) => (
              <OptionRow key={k} name="payment" checked={payment === k} disabled={!p.enabled} onChange={() => setPayment(k)} label={p.label} note={!p.enabled ? (p.note || 'قريبًا') : null} />
            ))}
          </section>

          <section className="card card-pad">
            <div className="field">
              <label htmlFor="notes">ملاحظات للطلب <span className="optional">(اختياري)</span></label>
              <textarea id="notes" className="textarea" value={form.notes} onChange={set('notes')} placeholder="مثلًا: رن الجرس مرتين" maxLength={300} />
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
          {mode === 'delivery' && zone && <p className="caption">التوصيل لـ {zone.name} خلال {zone.etaMin}–{zone.etaMax} دقيقة تقريبًا.</p>}
          <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={!orderingOpen || submitting || outOfZone} aria-busy={submitting}>
            {submitting ? 'جاري إرسال الطلب…' : <>أكّد الطلب · {currency(total)}</>}
          </button>
          <p className="caption text-center">بالضغط على تأكيد الطلب انت موافق على <Link to="/terms" className="brand">الشروط وسياسة الاسترجاع</Link>.</p>
        </aside>
      </div>
    </form>
  );
}
