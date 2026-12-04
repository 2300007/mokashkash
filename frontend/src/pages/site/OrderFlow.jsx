import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import { EmptyState, ErrorState, Loading, Notice, OrderNo, StarsInput, Status } from '../../components/ui.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { api, post } from '../../lib/api.js';
import { PHONE_RE, currency, fmtDateTime, fmtTime, normPhone, telHref } from '../../lib/constants.js';

const STEPS = [
  { key: 'pending', title: 'تم استلام الطلب', icon: 'receipt' },
  { key: 'confirmed', title: 'المطعم أكّد طلبك', icon: 'check' },
  { key: 'preparing', title: 'جاري تحضير طلبك', icon: 'chef' },
  { key: 'ready', title: 'جاهز ويتغلف', icon: 'package' },
  { key: 'out', title: 'خرج للتوصيل', icon: 'bike' },
  { key: 'delivered', title: 'تم التوصيل', icon: 'home' },
];
const stepsFor = (o) => (o.type === 'pickup'
  ? STEPS.filter((s) => s.key !== 'out').map((s) => (s.key === 'ready' ? { ...s, title: 'جاهز للاستلام من الفرع' } : s.key === 'delivered' ? { ...s, title: 'اتسلم من الفرع' } : s))
  : STEPS);

/** تحميل الطلب بالتوكن مع تحديث تلقائي كل 15 ثانية لحد ما يخلص */
function useOrder(token, { poll = true } = {}) {
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);
  const load = useCallback(async () => {
    try { setOrder(await api(`/track/${encodeURIComponent(token)}`)); setError(null); } catch (e) { setError(e); }
  }, [token]);
  useEffect(() => { setOrder(null); load(); }, [load]);
  useEffect(() => {
    if (!poll || !order || ['delivered', 'cancelled'].includes(order.status)) return undefined;
    const t = setInterval(() => document.visibilityState === 'visible' && load(), 15_000);
    return () => clearInterval(t);
  }, [poll, order, load]);
  return { order, setOrder, error, reload: load };
}

function OrderLines({ order }) {
  return (
    <ul className="stack gap-sm">
      {order.items.map((l, i) => (
        <li key={i} className="row gap-md">
          <span className="grow body-s"><strong>{l.name}</strong>{l.sizeLabel && ` · ${l.sizeLabel}`} × {l.qty}
            {l.options?.length ? <span className="subtle"> — {l.options.map((o) => o.label).join('، ')}</span> : null}
            {l.note && <span className="subtle d-block">“{l.note}”</span>}
          </span>
          <span className="label-m">{currency(l.lineTotal)}</span>
        </li>
      ))}
    </ul>
  );
}

function Totals({ order }) {
  return (
    <dl className="summary">
      <div><dt>المجموع الفرعي</dt><dd>{currency(order.subtotal)}</dd></div>
      {order.discount > 0 && <div className="success"><dt>خصم {order.couponCode && <span className="ltr">{order.couponCode}</span>}</dt><dd>− {currency(order.discount)}</dd></div>}
      {order.type === 'delivery' && <div><dt>رسوم التوصيل</dt><dd>{currency(order.deliveryFee)}</dd></div>}
      <div className="summary__total"><dt>الإجمالي</dt><dd>{currency(order.total)}</dd></div>
    </dl>
  );
}

/* ---------------- Order confirmed ---------------- */
export function OrderConfirmed() {
  const { token } = useParams();
  const { order, error, reload } = useOrder(token, { poll: false });
  const { showToast } = useStore();
  if (error) return <div className="container"><ErrorState error={error} onRetry={reload} /></div>;
  if (!order) return <Loading />;
  return (
    <div className="container page-pad narrow">
      <div className="success-hero">
        <div className="success-hero__icon"><Icon name="check" strokeWidth={2.6} /></div>
        <h1 className="display-m">طلبك وصلنا!</h1>
        <p className="muted">المطعم هيأكد طلبك خلال دقايق — تقدر تتابعه خطوة بخطوة.</p>
        <div className="order-chip">
          <span className="caption">رقم الطلب</span>
          <strong className="latin-display ltr">#{order.code}</strong>
          <button type="button" className="icon-btn" aria-label="انسخ رقم الطلب" onClick={() => { navigator.clipboard?.writeText(order.code); showToast('اتنسخ رقم الطلب'); }}><Icon name="copy" size={18} /></button>
        </div>
      </div>

      <div className="eta-card">
        <div>
          <strong className="label-l">{order.type === 'delivery' ? 'الوقت المتوقع للتوصيل' : 'هيبقى جاهز للاستلام خلال'}</strong>
          <p className="body-s">حسب وقت التحضير{order.type === 'delivery' ? ' والمنطقة' : ''}</p>
        </div>
        <span className="eta-card__time">{order.etaMin}–{order.etaMax} د</span>
      </div>

      <div className="card card-pad stack gap-md">
        <div className="row between"><h2 className="h4">حالة الطلب</h2><Status status={order.status} /></div>
        <OrderLines order={order} />
        <hr className="divider" />
        <Totals order={order} />
        <dl className="kv">
          <div><dt>الدفع</dt><dd>كاش عند الاستلام</dd></div>
          {order.type === 'delivery' && <div><dt>التوصيل إلى</dt><dd>{order.area}، {order.address}</dd></div>}
        </dl>
      </div>

      <Notice tone="info" icon="info">احتفظ برقم الطلب — تقدر تتابعه من «طلباتي» على الجهاز ده، أو من أي جهاز برقم الطلب ورقم موبايلك.</Notice>

      <div className="stack gap-md">
        <Link to={`/track/${order.token}`} className="btn btn--primary btn--lg btn--block">تابع طلبك</Link>
        <Link to="/" className="btn btn--secondary btn--lg btn--block">رجوع للرئيسية</Link>
      </div>
    </div>
  );
}

/* ---------------- /track بدون توكن: آخر طلب أو بحث ---------------- */
export function TrackLookup() {
  const { lastOrderToken, rememberOrder } = useStore();
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (lastOrderToken && !window.location.search.includes('lookup')) return <Navigate to={`/track/${lastOrderToken}`} replace />;
  const submit = async (e) => {
    e.preventDefault();
    if (!code.trim() || !PHONE_RE.test(normPhone(phone))) { setError('اكتب رقم الطلب ورقم الموبايل اللي طلبت بيه'); return; }
    setBusy(true);
    try {
      const { token } = await post('/track/lookup', { code, phone: normPhone(phone) });
      rememberOrder(token);
      navigate(`/track/${token}`);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  return (
    <div className="login-page">
      <form className="login-card card card-pad stack gap-lg" onSubmit={submit}>
        <div className="text-center stack gap-xs">
          <h1 className="h2">تابع طلبك</h1>
          <p className="muted body-s">اكتب رقم الطلب ورقم الموبايل اللي طلبت بيه</p>
        </div>
        <div className="field"><label htmlFor="t-code">رقم الطلب</label><input id="t-code" className="input" dir="ltr" value={code} onChange={(e) => setCode(e.target.value)} placeholder="MK-1001" /></div>
        <div className="field"><label htmlFor="t-phone">رقم الموبايل</label><input id="t-phone" className="input" dir="ltr" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01X XXXX XXXX" /></div>
        {error && <span className="field-error" role="alert">{error}</span>}
        <button type="submit" className="btn btn--primary btn--lg" disabled={busy}>{busy ? 'جاري البحث…' : 'تابع الطلب'}</button>
        <Link to="/menu" className="btn btn--secondary">اطلب دلوقتي</Link>
      </form>
    </div>
  );
}

/* ---------------- Live tracking ---------------- */
export function Track() {
  const { token } = useParams();
  const { order, setOrder, error, reload } = useOrder(token);
  const { restaurant: R, rememberOrder } = useStore();
  const navigate = useNavigate();
  const [cancelling, setCancelling] = useState(false);
  useEffect(() => { if (order) rememberOrder(order.token); }, [order?.token]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error) return <div className="container"><ErrorState error={error} onRetry={reload} /></div>;
  if (!order) return <Loading label="جاري تحميل الطلب…" />;

  const steps = stepsFor(order);
  const cancelled = order.status === 'cancelled';
  const idx = cancelled ? -1 : steps.findIndex((s) => s.key === order.status);
  const current = steps[idx];
  const done = order.status === 'delivered';
  const pct = cancelled ? 0 : Math.round(((idx + 1) / steps.length) * 100);
  const eventAt = (k) => order.events.find((e) => e.status === k)?.at;
  const eta = new Date(new Date(order.createdAt).getTime() + order.etaMax * 60000).toISOString();

  const cancel = async () => {
    if (!window.confirm('متأكد إنك عايز تلغي الطلب؟')) return;
    setCancelling(true);
    try { setOrder(await post(`/track/${order.token}/cancel`, { reason: 'العميل لغى الطلب من الموقع' })); } catch (e) { alert(e.message); reload(); } finally { setCancelling(false); }
  };

  return (
    <div className="container page-pad">
      <div className="track-hero">
        <div className="stack gap-sm">
          <div className="row gap-sm wrap"><span className="body-s"><OrderNo id={order.code} /></span><Status status={order.status} /></div>
          <h1 className="display-m">{cancelled ? 'الطلب اتلغى' : done ? 'بالهنا والشفا! ❤️' : `${current?.title}${order.status === 'preparing' ? ' 🔥' : ''}`}</h1>
          <p className="body-s muted-inverse">{cancelled ? (order.cancelReason || 'لو محتاج حاجة كلّمنا') : 'الحالة بتتحدث تلقائيًا — مش محتاج تعمل ريفريش'}</p>
          {!cancelled && <div className="progress progress--inverse" aria-label={`التقدم ${pct}%`}><span style={{ width: `${pct}%` }} /></div>}
        </div>
        {!cancelled && !done && (
          <div className="stack gap-sm track-hero__eta">
            <span className="caption-inverse">متوقع قبل</span>
            <strong className="display-s">{fmtTime(eta)}</strong>
          </div>
        )}
      </div>

      <div className="two-col two-col--even">
        <section className="card card-pad">
          <h2 className="h3" style={{ marginBottom: 16 }}>مراحل الطلب</h2>
          {cancelled ? <Notice tone="danger" icon="x">الطلب اتلغى {fmtDateTime(order.updatedAt)}.</Notice> : (
            <ol className="timeline">
              {steps.map((s, i) => (
                <li key={s.key} className={`timeline__step ${i < idx || (done && i === idx) ? 'is-done' : i === idx ? 'is-current' : ''}`}>
                  <span className="timeline__dot"><Icon name={i < idx || done ? 'check' : s.icon} /></span>
                  <div>
                    <strong>{s.title}</strong>
                    <span className="caption">{eventAt(s.key) ? fmtTime(eventAt(s.key)) : '—'}</span>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        <div className="stack gap-lg">
          {order.type === 'delivery' && order.deliveryPin && !cancelled && !done && (
            <div className="otp-card">
              <div><strong className="label-l">كود الاستلام</strong><p className="body-s">اديه للمندوب وقت ما يسلّمك الطلب</p></div>
              <span className="latin-display otp-card__code ltr">{order.deliveryPin}</span>
            </div>
          )}
          {order.driver && (
            <div className="card card-pad row gap-md">
              <span className="avatar avatar--sm">{order.driver.name[0]}</span>
              <div className="grow"><strong>{order.driver.name}</strong><span className="caption d-block">المندوب في الطريق ليك</span></div>
              <a href={telHref(order.driver.phone)} className="btn btn--secondary btn--sm"><Icon name="phone" />اتصل</a>
            </div>
          )}

          <section className="card card-pad stack gap-md" id="order-details">
            <h2 className="h3">تفاصيل الطلب</h2>
            <OrderLines order={order} />
            <hr className="divider" />
            <Totals order={order} />
            <dl className="kv">
              <div><dt>الدفع</dt><dd>كاش عند الاستلام</dd></div>
              {order.type === 'delivery' ? <div><dt>العنوان</dt><dd>{order.area} · {order.address}</dd></div> : <div><dt>الاستلام من</dt><dd>{R.branchName}</dd></div>}
            </dl>
          </section>

          <div className="row gap-md wrap">
            {R.phones?.[0] && <a href={telHref(R.phones[0])} className="btn btn--secondary grow"><Icon name="phone" />كلّم المطعم</a>}
            {done && !order.reviewed && <button type="button" className="btn btn--primary grow" onClick={() => navigate(`/rate/${order.token}`)}><Icon name="star" />قيّم طلبك</button>}
            {done && order.reviewed && <span className="badge badge--discount">شكرًا على تقييمك ❤️</span>}
            {order.canCancel && <button type="button" className="btn btn--danger-outline grow" onClick={cancel} disabled={cancelling}>{cancelling ? '…' : 'إلغاء الطلب'}</button>}
          </div>
          {order.canCancel && <p className="caption">تقدر تلغي الطلب لحد ما المطبخ يبدأ التحضير.</p>}
        </div>
      </div>
    </div>
  );
}

/* ---------------- طلباتي (على الجهاز ده) ---------------- */
export function MyOrders() {
  const { myOrders } = useStore();
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState(null);
  const load = useCallback(async () => {
    try { setOrders(await post('/orders/mine', { tokens: myOrders })); setError(null); } catch (e) { setError(e); }
  }, [myOrders]);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="container page-pad">
      <div className="page-title row between wrap gap-md">
        <h1 className="display-m">طلباتي</h1>
        <Link to="/track?lookup=1" className="btn btn--secondary btn--sm"><Icon name="search" />دوّر على طلب برقمه</Link>
      </div>
      {error ? <ErrorState error={error} onRetry={load} /> : !orders ? <Loading /> : !orders.length ? (
        <EmptyState icon="receipt" title="مفيش طلبات على الجهاز ده" text="الطلبات اللي بتعملها من الجهاز ده بتظهر هنا. لو طلبت من جهاز تاني، دوّر برقم الطلب والموبايل." action={<div className="row gap-md wrap"><Link to="/menu" className="btn btn--primary">اطلب دلوقتي</Link><Link to="/track?lookup=1" className="btn btn--secondary">دوّر على طلب</Link></div>} />
      ) : (
        <div className="stack gap-md" style={{ maxWidth: 760 }}>
          {orders.map((o) => (
            <article key={o.token} className="card card-pad stack gap-sm">
              <div className="row between gap-md">
                <h2 className="h4"><OrderNo id={o.code} /></h2>
                <Status status={o.status} />
              </div>
              <p className="body-s muted">{o.items.map((i) => `${i.name}${i.sizeLabel ? ` (${i.sizeLabel})` : ''} × ${i.qty}`).join(' · ')}</p>
              <div className="row between">
                <span className="caption">{fmtDateTime(o.createdAt)} · {o.type === 'delivery' ? 'توصيل' : 'استلام'}</span>
                <strong className="price-m">{currency(o.total)}</strong>
              </div>
              <div className="row gap-sm wrap">
                <Link to={`/track/${o.token}`} className="btn btn--primary btn--sm grow">{['delivered', 'cancelled'].includes(o.status) ? 'التفاصيل' : 'تابع الطلب'}</Link>
                {o.status === 'delivered' && !o.reviewed && <Link to={`/rate/${o.token}`} className="btn btn--secondary btn--sm grow"><Icon name="star" />قيّم الطلب</Link>}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------- Rate (3-part) ---------------- */
export function Rate() {
  const { token } = useParams();
  const { order, error, reload } = useOrder(token, { poll: false });
  const navigate = useNavigate();
  const [restaurant, setRestaurant] = useState(0);
  const [delivery, setDelivery] = useState(0);
  const [products, setProducts] = useState({});
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  if (error) return <div className="container"><ErrorState error={error} onRetry={reload} /></div>;
  if (!order) return <Loading />;
  if (order.status !== 'delivered') {
    return <div className="container"><EmptyState icon="star" title="تقدر تقيّم بعد ما الطلب يوصلك" text="أول ما الطلب يتسلّم هتلاقي زرار التقييم في صفحة التتبع." action={<Link to={`/track/${order.token}`} className="btn btn--primary">تابع الطلب</Link>} /></div>;
  }
  if (order.reviewed) {
    return <div className="container"><EmptyState icon="heart" title="انت قيّمت الطلب ده قبل كده" text="شكرًا إنك شاركتنا رأيك ❤️" action={<Link to="/menu" className="btn btn--primary">اطلب تاني</Link>} /></div>;
  }
  const uniqueItems = order.items.filter((l, i, a) => a.findIndex((x) => x.productId === l.productId) === i);

  const submit = async (e) => {
    e.preventDefault();
    if (!restaurant) { setErr('اختار تقييمك للمطعم الأول'); return; }
    setBusy(true);
    try {
      await post(`/track/${order.token}/review`, {
        restaurant, delivery: delivery || undefined, text: text.trim() || undefined,
        products: Object.entries(products).map(([productId, stars]) => ({ productId, stars })),
      });
      navigate('/thanks', { replace: true });
    } catch (e2) { setErr(e2.message); setBusy(false); }
  };

  return (
    <form className="container page-pad narrow stack gap-xl" onSubmit={submit}>
      <div className="text-center stack gap-sm">
        <h1 className="display-m">إيه رأيك في أكلك من مكشكش؟ ❤️</h1>
        <p className="muted"><OrderNo id={order.code} /></p>
        <p className="caption" dir="ltr" lang="en">How was your Mokashkash experience?</p>
      </div>

      <section className="card card-pad stack gap-md rate-block">
        <h2 className="h4">أ · تقييم المطعم</h2>
        <p className="body-s muted">الأكل، الطعم، التغليف</p>
        <StarsInput value={restaurant} onChange={(v) => { setRestaurant(v); setErr(''); }} label="تقييم المطعم" />
      </section>

      <section className="card card-pad stack gap-md">
        <h2 className="h4">ب · تقييم الأصناف</h2>
        {uniqueItems.map((l) => (
          <div key={l.productId} className="row between gap-md wrap rate-row">
            <strong>{l.name}</strong>
            <StarsInput size="sm" value={products[l.productId] || 0} onChange={(v) => setProducts((p) => ({ ...p, [l.productId]: v }))} label={`تقييم ${l.name}`} />
          </div>
        ))}
      </section>

      {order.type === 'delivery' && (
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

      {err && <Notice tone="danger" icon="alert">{err}</Notice>}
      <Notice tone="success" icon="shield">تقييم موثّق مرتبط بطلب <span className="ltr">#{order.code}</span> — بيوصل للمطعم وبيتراجع قبل النشر.</Notice>

      <div className="stack gap-md">
        <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={busy}>{busy ? 'جاري الإرسال…' : 'ابعت التقييم'}</button>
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
        <Link to="/orders" className="btn btn--secondary btn--lg btn--block">طلباتي</Link>
      </div>
    </div>
  );
}
