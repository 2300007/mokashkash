import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import { EmptyState, Notice } from '../../components/ui.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { post } from '../../lib/api.js';
import { PHONE_RE, currency, fmtDate, normPhone, telHref } from '../../lib/constants.js';

const OFFER_IMAGES = ['/images/food/hero-bucket-and-sandwich.webp', '/images/food/family-meal.webp', '/images/food/cheddar-fries.webp'];

/* ---------------- Offers ---------------- */
export function Offers() {
  const { showToast, coupons } = useStore();
  const copy = (code) => { navigator.clipboard?.writeText(code); showToast(`اتنسخ الكود ${code}`); };
  return (
    <div className="container page-pad">
      <div className="page-title stack gap-sm">
        <h1 className="display-m">العروض</h1>
        <p className="muted">انسخ الكود واستخدمه في السلة.</p>
      </div>
      {!coupons.length ? (
        <EmptyState icon="tag" title="مفيش عروض شغّالة دلوقتي" text="تابعنا — العروض الجديدة بتظهر هنا أول بأول." action={<Link to="/menu" className="btn btn--primary">تصفح المنيو</Link>} />
      ) : (
        <div className="offers-grid">
          {coupons.map((c, i) => (
            <article key={c.code} className="offer-card">
              <img src={OFFER_IMAGES[i % OFFER_IMAGES.length]} alt="" loading="lazy" width="400" height="260" />
              <div className="offer-card__body stack gap-sm">
                <div className="row between gap-sm">
                  <h2 className="h3">{c.type === 'percent' ? `خصم ${c.value}%` : `خصم ${currency(c.value)}`}</h2>
                  {c.endsAt && <span className="badge badge--best">ساري لحد {fmtDate(c.endsAt)}</span>}
                </div>
                <p className="body-s muted">{c.description || (c.minOrder ? `على الطلبات فوق ${currency(c.minOrder)}` : 'على أي طلب')}</p>
                {c.minOrder > 0 && c.description && <p className="caption">الحد الأدنى {currency(c.minOrder)}{c.maxDiscount ? ` · أقصى خصم ${currency(c.maxDiscount)}` : ''}</p>}
                <div className="coupon-row">
                  <span className="latin-display ltr">{c.code}</span>
                  <button type="button" className="btn btn--dark btn--sm" onClick={() => copy(c.code)}><Icon name="copy" />انسخ</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------- Branch & contact ---------------- */
export function Branches() {
  const { restaurant: R, ordering } = useStore();
  const [form, setForm] = useState({ name: '', phone: '', message: '' });
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    if (!PHONE_RE.test(normPhone(form.phone))) { setError('رقم الموبايل مش صحيح'); return; }
    setBusy(true);
    try { await post('/contact', { ...form, phone: normPhone(form.phone) }); setSent(true); setError(''); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  return (
    <div className="container page-pad">
      <div className="page-title"><h1 className="display-m">الفرع وتواصل معنا</h1></div>
      <div className="two-col two-col--even">
        <article className="card overflow-hidden">
          <a className="map-placeholder map-placeholder--tall" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(R.mapsQuery || R.address || '')}`} target="_blank" rel="noreferrer">
            <span className="icon-btn"><Icon name="map" /></span>
            <strong>افتح الموقع على خرائط جوجل</strong>
            <span className="caption">{R.shortAddress}</span>
          </a>
          <div className="card-pad stack gap-md">
            <div className="row between"><h2 className="h3">{R.branchName}</h2><span className="badge badge--discount">الفرع الرئيسي</span></div>
            <p className="row gap-sm muted"><Icon name="pin" size={18} />{R.address}</p>
            {ordering.hoursText && <p className="row gap-sm muted"><Icon name="clock" size={18} />مواعيد العمل: {ordering.hoursText}</p>}
            <div className="row gap-sm wrap">
              {(R.phones || []).map((p) => <a key={p} href={telHref(p)} className="btn btn--secondary"><Icon name="phone" /><span className="ltr">{p}</span></a>)}
              {R.whatsapp && <a href={`https://wa.me/${R.whatsapp}`} target="_blank" rel="noreferrer" className="btn btn--dark"><Icon name="whatsapp" />واتساب</a>}
            </div>
          </div>
        </article>

        <section id="contact" className="card card-pad stack gap-lg">
          <h2 className="h3">ابعتلنا رسالة</h2>
          {sent ? (
            <Notice tone="success" icon="check">وصلتنا رسالتك، هنرد عليك في أقرب وقت على رقمك.</Notice>
          ) : (
            <form className="stack gap-md" onSubmit={submit}>
              <div className="field"><label htmlFor="c-name">الاسم</label><input id="c-name" className="input" required minLength={2} maxLength={60} value={form.name} onChange={set('name')} /></div>
              <div className="field"><label htmlFor="c-phone">رقم الموبايل</label><input id="c-phone" className="input" required inputMode="tel" dir="ltr" placeholder="01X XXXX XXXX" value={form.phone} onChange={set('phone')} /></div>
              <div className="field"><label htmlFor="c-msg">رسالتك</label><textarea id="c-msg" className="textarea" required minLength={5} maxLength={1000} value={form.message} onChange={set('message')} /></div>
              {error && <span className="field-error" role="alert">{error}</span>}
              <button type="submit" className="btn btn--primary btn--lg" disabled={busy}>{busy ? 'جاري الإرسال…' : 'ابعت'}</button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}

/* ---------------- Terms ---------------- */
export function Terms() {
  const { restaurant: R } = useStore();
  return (
    <div className="container page-pad narrow stack gap-lg">
      <h1 className="display-m">الشروط وسياسة الخصوصية</h1>
      <div className="card card-pad stack gap-md body-m">
        <h2 className="h4">الطلب</h2>
        <p className="muted">الطلب بيتأكد لما المطعم يقبله. الأسعار المعروضة بالجنيه المصري وبتتحسب نهائيًا وقت تأكيد الطلب. الدفع كاش عند الاستلام.</p>
        <h2 className="h4">بياناتك</h2>
        <p className="muted">بنستخدم اسمك ورقمك وعنوانك عشان نوصلك الطلب ونكلمك بخصوصه بس، ومش بنشاركهم مع أي طرف تالت.</p>
        <h2 className="h4">الإلغاء والاسترجاع</h2>
        <p className="muted">تقدر تلغي الطلب من صفحة التتبع لحد ما المطبخ يبدأ التحضير. بعد كده كلّمنا{R.phones?.[0] && <> على <span className="ltr">{R.phones[0]}</span></>} ولو فيه أي مشكلة في الطلب هنحلها معاك.</p>
        <h2 className="h4">التقييمات</h2>
        <p className="muted">التقييمات مرتبطة بطلبات حقيقية اتسلّمت، وبتتراجع قبل النشر.</p>
      </div>
    </div>
  );
}

/* ---------------- 404 ---------------- */
export function NotFound() {
  return (
    <div className="container">
      <EmptyState icon="search" title="الصفحة دي مش موجودة" text="يمكن اللينك اتغير أو اتكتب غلط. ارجع للرئيسية أو شوف المنيو." action={<div className="row gap-md wrap"><Link to="/" className="btn btn--primary">الرئيسية</Link><Link to="/menu" className="btn btn--secondary">المنيو</Link></div>} />
    </div>
  );
}
