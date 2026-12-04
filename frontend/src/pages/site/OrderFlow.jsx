import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import { DemoTag, EmptyState, Notice, OrderNo, StarsInput, Status } from '../../components/ui.jsx';
import { lineTotal, useStore } from '../../context/StoreContext.jsx';
import { RESTAURANT, SETTINGS, currency } from '../../data/restaurant.js';

const STEPS = [
  { key: 'pending', title: 'تم استلام الطلب', icon: 'receipt' },
  { key: 'confirmed', title: 'المطعم أكّد طلبك', icon: 'check' },
  { key: 'preparing', title: 'جاري تحضير طلبك', icon: 'chef' },
  { key: 'ready', title: 'جاهز ويتغلف', icon: 'package' },
  { key: 'out', title: 'خرج للتوصيل', icon: 'bike' },
  { key: 'delivered', title: 'تم التوصيل', icon: 'home' },
];

function NoOrder() {
  return (
    <div className="container">
      <EmptyState icon="receipt" title="مفيش طلب حالي" text="لما تطلب، هتقدر تتابع طلبك من هنا خطوة بخطوة." action={<Link to="/menu" className="btn btn--primary">اطلب دلوقتي</Link>} />
    </div>
  );
}

const fmtTime = (iso, addMin = 0) => new Date(new Date(iso).getTime() + addMin * 60000).toLocaleTimeString('ar-EG-u-nu-latn', { hour: 'numeric', minute: '2-digit' });

/* ---------------- Order confirmed ---------------- */
export function OrderConfirmed() {
  const { lastOrder } = useStore();
  if (!lastOrder) return <NoOrder />;
  return (
    <div className="container page-pad narrow">
      <div className="success-hero">
        <div className="success-hero__icon"><Icon name="check" strokeWidth={2.6} /></div>
        <h1 className="display-m">طلبك وصلنا!</h1>
        <p className="muted">هنبعتلك إشعار مع كل خطوة لحد ما الأكل يوصلك.</p>
        <div className="order-chip">
          <span className="caption">رقم الطلب</span>
          <strong className="latin-display ltr">#{lastOrder.id}</strong>
          <button type="button" className="icon-btn" aria-label="انسخ رقم الطلب" onClick={() => navigator.clipboard?.writeText(lastOrder.id)}><Icon name="copy" size={18} /></button>
        </div>
        <DemoTag>رقم تجريبي — الرقم الحقيقي من السيستم</DemoTag>
      </div>

      <div className="eta-card">
        <div>
          <strong className="label-l">{lastOrder.mode === 'delivery' ? 'الوقت المتوقع للتوصيل' : 'هيبقى جاهز للاستلام خلال'}</strong>
          <p className="body-s">حسب وقت التحضير والمنطقة</p>
        </div>
        <span className="eta-card__time">{SETTINGS.etaMinutes[0]}–{SETTINGS.etaMinutes[1]} د</span>
      </div>

      <div className="card card-pad stack gap-md">
        <div className="row between"><h2 className="h4">حالة الطلب</h2><Status status={lastOrder.status} /></div>
        <p className="body-s muted">مستنيين المطعم يأكد طلبك · عادةً في أقل من 5 دقايق</p>
        <dl className="kv">
          <div><dt>الدفع</dt><dd>كاش عند الاستلام</dd></div>
          {lastOrder.address && <div><dt>التوصيل إلى</dt><dd>{lastOrder.address.area}، {lastOrder.address.text}</dd></div>}
          <div><dt>الإجمالي</dt><dd className="price-m">{currency(lastOrder.total)}</dd></div>
        </dl>
      </div>

      <div className="stack gap-md">
        <Link to="/track" className="btn btn--primary btn--lg btn--block">تابع طلبك</Link>
        <Link to="/" className="btn btn--secondary btn--lg btn--block">رجوع للرئيسية</Link>
      </div>
    </div>
  );
}

/* ---------------- Live tracking ---------------- */
export function Track() {
  const { lastOrder } = useStore();
  const navigate = useNavigate();
  // ⚠️ تجريبي: الحالة بتتحدث هنا بزرار "الخطوة الجاية" — في الحقيقة بتيجي من الباك إند (WebSocket/Polling)
  const [stepIdx, setStepIdx] = useState(2);
  if (!lastOrder) return <NoOrder />;

  const steps = lastOrder.mode === 'pickup' ? STEPS.filter((s) => s.key !== 'out').map((s) => (s.key === 'delivered' ? { ...s, title: 'اتسلم من الفرع' } : s)) : STEPS;
  const idx = Math.min(stepIdx, steps.length - 1);
  const current = steps[idx];
  const done = idx === steps.length - 1;
  const pct = Math.round(((idx + 1) / steps.length) * 100);

  return (
    <div className="container page-pad">
      <div className="track-hero">
        <div className="stack gap-sm">
          <div className="row gap-sm wrap"><span className="body-s"><OrderNo id={lastOrder.id} /></span><Status status={current.key} /><DemoTag /></div>
          <h1 className="display-m">{done ? 'بالهنا والشفا! ❤️' : `${current.title}${current.key === 'preparing' ? ' 🔥' : ''}`}</h1>
          <p className="body-s muted-inverse">الحالة بتتحدث تلقائيًا من المطبخ — مش محتاج تعمل ريفريش</p>
          <div className="progress progress--inverse" aria-label={`التقدم ${pct}%`}><span style={{ width: `${pct}%` }} /></div>
        </div>
        <div className="stack gap-sm track-hero__eta">
          <span className="caption-inverse">متوقع</span>
          <strong className="display-s">{fmtTime(lastOrder.createdAt, SETTINGS.etaMinutes[1])}</strong>
        </div>
      </div>

      <div className="two-col two-col--even">
        <section className="card card-pad">
          <h2 className="h3" style={{ marginBottom: 16 }}>مراحل الطلب</h2>
          <ol className="timeline">
            {steps.map((s, i) => (
              <li key={s.key} className={`timeline__step ${i < idx ? 'is-done' : i === idx ? 'is-current' : ''}`}>
                <span className="timeline__dot"><Icon name={i < idx ? 'check' : s.icon} /></span>
                <div>
                  <strong>{s.title}</strong>
                  <span className="caption">{i <= idx ? fmtTime(lastOrder.createdAt, i * 4) : '—'}</span>
                </div>
              </li>
            ))}
          </ol>
          <button type="button" className="btn btn--ghost btn--sm" disabled={done} onClick={() => setStepIdx((n) => n + 1)}>
            <Icon name="refresh" />محاكاة الخطوة الجاية (تجريبي)
          </button>
        </section>

        <div className="stack gap-lg">
          {lastOrder.mode === 'delivery' && (
            <>
              <div className="otp-card">
                <div><strong className="label-l">كود الاستلام</strong><p className="body-s">اديه للمندوب وقت ما يسلّمك الطلب</p></div>
                <span className="latin-display otp-card__code ltr">4827</span>
              </div>
              <div className="map-placeholder">
                <span className="icon-btn"><Icon name="bike" /></span>
                <strong>مكان المندوب على الخريطة</strong>
                <span className="caption">يظهر لما الطلب يخرج للتوصيل · Phase 2</span>
              </div>
            </>
          )}

          <section className="card card-pad stack gap-md" id="order-details">
            <h2 className="h3">تفاصيل الطلب</h2>
            <ul className="stack gap-sm">
              {lastOrder.lines.map((l) => (
                <li key={l.key} className="row gap-md">
                  {l.image && <img src={l.image} alt="" width="48" height="48" className="thumb" />}
                  <span className="grow body-s"><strong>{l.name}</strong>{l.sizeLabel && ` · ${l.sizeLabel}`} × {l.qty}{l.options?.length ? <span className="subtle"> — {l.options.map((o) => o.label).join('، ')}</span> : null}</span>
                  <span className="label-m">{currency(lineTotal(l))}</span>
                </li>
              ))}
            </ul>
            <hr className="divider" />
            <dl className="kv">
              <div><dt>الإجمالي</dt><dd className="brand price-m">{currency(lastOrder.total)}</dd></div>
              <div><dt>الدفع</dt><dd>كاش عند الاستلام</dd></div>
              {lastOrder.address && <div><dt>العنوان</dt><dd>{lastOrder.address.area} · {lastOrder.address.text}</dd></div>}
            </dl>
          </section>

          <div className="row gap-md wrap">
            <a href={`tel:${RESTAURANT.phones[0].replace(/\s/g, '')}`} className="btn btn--secondary grow"><Icon name="phone" />كلّم المطعم</a>
            {done
              ? <button type="button" className="btn btn--primary grow" onClick={() => navigate('/rate')}><Icon name="star" />قيّم طلبك</button>
              : <button type="button" className="btn btn--ghost grow" disabled={idx > 1}>إلغاء الطلب</button>}
          </div>
          {!done && <p className="caption">تقدر تلغي الطلب لحد ما المطعم يبدأ التحضير.</p>}
        </div>
      </div>
    </div>
  );
}

/* ---------------- Rate (3-part) ---------------- */
export function Rate() {
  const { lastOrder } = useStore();
  const navigate = useNavigate();
  const [restaurant, setRestaurant] = useState(0);
  const [delivery, setDelivery] = useState(0);
  const [products, setProducts] = useState({});
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  if (!lastOrder) return <NoOrder />;

  const submit = (e) => {
    e.preventDefault();
    if (!restaurant) { setError('اختار تقييمك للمطعم الأول'); return; }
    // ⚠️ هنا المفروض POST /api/reviews — التقييم مرتبط برقم الطلب (تقييم موثّق)
    navigate('/thanks');
  };

  return (
    <form className="container page-pad narrow stack gap-xl" onSubmit={submit}>
      <div className="text-center stack gap-sm">
        <h1 className="display-m">إيه رأيك في أكلك من مكشكش؟ ❤️</h1>
        <p className="muted"><OrderNo id={lastOrder.id} /></p>
        <p className="caption" dir="ltr" lang="en">How was your Mokashkash experience?</p>
      </div>

      <section className="card card-pad stack gap-md rate-block">
        <h2 className="h4">أ · تقييم المطعم</h2>
        <p className="body-s muted">الأكل، الطعم، التغليف</p>
        <StarsInput value={restaurant} onChange={(v) => { setRestaurant(v); setError(''); }} label="تقييم المطعم" />
        {error && <span className="field-error" role="alert">{error}</span>}
      </section>

      <section className="card card-pad stack gap-md">
        <h2 className="h4">ب · تقييم الأصناف</h2>
        {lastOrder.lines.map((l) => (
          <div key={l.key} className="row between gap-md wrap rate-row">
            <span className="row gap-md">{l.image && <img src={l.image} alt="" width="48" height="48" className="thumb" />}<strong>{l.name}</strong></span>
            <StarsInput size="sm" value={products[l.key] || 0} onChange={(v) => setProducts((p) => ({ ...p, [l.key]: v }))} label={`تقييم ${l.name}`} />
          </div>
        ))}
      </section>

      {lastOrder.mode === 'delivery' && (
        <section className="card card-pad stack gap-md rate-block">
          <h2 className="h4">ج · تقييم التوصيل</h2>
          <p className="body-s muted">السرعة وتعامل المندوب</p>
          <StarsInput value={delivery} onChange={setDelivery} label="تقييم التوصيل" />
        </section>
      )}

      <div className="field">
        <label htmlFor="review">عايز تقولنا حاجة؟ <span className="optional">(اختياري)</span></label>
        <textarea id="review" className="textarea" maxLength={300} value={text} onChange={(e) => setText(e.target.value)} placeholder="اكتب رأيك بصراحة…" />
      </div>

      <Notice tone="success" icon="shield">تقييم موثّق مرتبط بطلب <span className="ltr">#{lastOrder.id}</span> · تقدر تعدّله خلال 48 ساعة</Notice>

      <div className="stack gap-md">
        <button type="submit" className="btn btn--primary btn--lg btn--block">ابعت التقييم</button>
        <Link to="/" className="btn btn--ghost btn--block">بعدين</Link>
      </div>
    </form>
  );
}

/* ---------------- Thanks ---------------- */
export function Thanks() {
  return (
    <div className="container page-pad narrow">
      <div className="success-hero">
        <div className="success-hero__icon success-hero__icon--heart"><Icon name="heart" strokeWidth={2.4} /></div>
        <h1 className="display-m">شكرًا إنك شاركتنا رأيك، رأيك بيفرق معانا ❤️</h1>
        <p className="muted">بنقرأ كل تقييم وبنستخدمه عشان نحسّن الأكل والتوصيل.</p>
      </div>
      <div className="stack gap-md">
        <Link to="/menu" className="btn btn--primary btn--lg btn--block">اطلب تاني</Link>
        <Link to="/account" className="btn btn--secondary btn--lg btn--block">شوف تقييماتي</Link>
      </div>
    </div>
  );
}
