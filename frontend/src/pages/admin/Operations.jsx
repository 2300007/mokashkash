import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import { ErrorState, Loading, Notice, OrderNo, Status } from '../../components/ui.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { patch, post } from '../../lib/api.js';
import { ORDER_STATUSES, ago, currency, fmtDateTime, fmtTime, telHref } from '../../lib/constants.js';
import useApi from '../../lib/useApi.js';
import { PageHead, useAdmin, useLive } from './AdminLayout.jsx';

const pct = (a, b) => (b ? `${a >= b ? '+' : ''}${Math.round(((a - b) / b) * 100)}%` : null);

/* ---------------- A1 · Dashboard ---------------- */
export function Dashboard() {
  const { data: d, error, loading, reload } = useApi('/admin/dashboard');
  useLive('order', () => reload({ silent: true }));
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !d) return <Loading />;
  const max = Math.max(1, ...d.hours.map((h) => h.count));
  const hours = d.hours.filter((h) => h.hour >= 11 || h.hour <= 3);
  const kpis = [
    { title: 'مبيعات النهارده', value: currency(d.today.sales), delta: pct(d.today.sales, d.yesterday.sales), icon: 'wallet' },
    { title: 'عدد الطلبات', value: d.today.count, delta: pct(d.today.count, d.yesterday.count), icon: 'receipt' },
    { title: 'متوسط قيمة الطلب', value: currency(d.today.avg), delta: pct(d.today.avg, d.yesterday.avg), icon: 'chart' },
    { title: 'متوسط وقت التحضير', value: d.today.prepMinutes != null ? `${d.today.prepMinutes} د` : '—', icon: 'clock' },
  ];
  return (
    <>
      <PageHead title="نظرة عامة" sub="النهارده · بتوقيت القاهرة">
        <Link to="/admin/reports" className="btn btn--secondary btn--sm"><Icon name="trending" />التقارير</Link>
      </PageHead>

      {(!d.setup.zonesReviewed || !d.setup.hoursReviewed) && (
        <Notice tone="warning" icon="settings">
          قبل الإطلاق: {!d.setup.zonesReviewed && 'راجع رسوم مناطق التوصيل'}{!d.setup.zonesReviewed && !d.setup.hoursReviewed && ' و'}{!d.setup.hoursReviewed && 'حدد مواعيد العمل'} من <Link to="/admin/settings" className="brand">الإعدادات</Link>.
        </Notice>
      )}

      <div className="kpi-grid">
        {kpis.map((k) => (
          <div key={k.title} className="kpi-card">
            <div className="row between"><span className="body-s muted">{k.title}</span><span className="kpi-card__icon"><Icon name={k.icon} size={20} /></span></div>
            <strong className="kpi">{k.value}</strong>
            {k.delta && <span className={`label-s ${k.delta.startsWith('+') ? 'success' : 'danger'}`}>{k.delta} عن امبارح</span>}
          </div>
        ))}
      </div>

      <div className="admin-grid-2">
        <section className="panel">
          <div className="panel__head"><h2 className="h4">الطلبات حسب الساعة</h2><span className="caption">النهارده</span></div>
          {d.today.count === 0 ? <p className="caption" style={{ padding: 40, textAlign: 'center' }}>لسه مفيش طلبات النهارده</p> : (
            <div className="bars" role="img" aria-label="عدد الطلبات حسب الساعة">
              {hours.map(({ hour, count }) => (
                <div key={hour} className="bars__col" title={`${hour}:00 — ${count} طلب`}>
                  <span className="bars__val">{count || ''}</span>
                  <span className="bars__bar" style={{ height: `${(count / max) * 100}%` }} />
                  <span className="bars__label">{hour}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel__head"><h2 className="h4">الأكثر مبيعًا</h2><span className="caption">النهارده</span></div>
          {!d.topItems.length ? <p className="caption">مفيش مبيعات لسه</p> : (
            <ol className="rank-list">
              {d.topItems.map((t, i) => (
                <li key={t.name}>
                  <span className="rank-list__n">{i + 1}</span>
                  <span className="grow"><strong>{t.name}</strong><span className="caption d-block">{t.qty} قطعة</span></span>
                  <span className="label-m">{currency(t.revenue)}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <div className="admin-grid-2">
        <section className="panel">
          <div className="panel__head"><h2 className="h4">طلبات شغالة دلوقتي</h2><Link to="/admin/orders" className="link-more">كل الطلبات<Icon name="chevronLeft" size={16} /></Link></div>
          {!d.live.length ? <p className="caption">مفيش طلبات مفتوحة</p> : (
            <div className="table-scroll">
              <table className="table">
                <thead><tr><th>الطلب</th><th>العميل</th><th>الإجمالي</th><th>الحالة</th><th>الوقت</th></tr></thead>
                <tbody>
                  {d.live.map((o) => (
                    <tr key={o.id}>
                      <td><Link to={`/admin/orders?id=${o.id}`} className="ltr label-m">#{o.code}</Link></td><td>{o.name}</td><td>{currency(o.total)}</td><td><Status status={o.status} /></td>
                      <td className={o.late ? 'danger label-s' : 'caption'}>{o.late ? `متأخر · ${o.minutesAgo} د` : `من ${o.minutesAgo} د`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <section className="panel">
          <div className="panel__head"><h2 className="h4">تنبيهات المخزون</h2><Link to="/admin/inventory" className="link-more">المخزون<Icon name="chevronLeft" size={16} /></Link></div>
          {!d.lowStock.length ? <p className="caption">كل الخامات فوق الحد الأدنى</p> : (
            <ul className="stack gap-sm">
              {d.lowStock.map((i) => (
                <li key={i.id} className={`alert-row ${i.qty === 0 ? 'is-out' : ''}`}>
                  <Icon name="alert" size={18} />
                  <span className="grow"><strong>{i.item}</strong> — {i.qty === 0 ? 'خلص' : `فاضل ${i.qty} ${i.unit}`}</span>
                  <span className="caption">الحد الأدنى {i.min_qty}</span>
                </li>
              ))}
            </ul>
          )}
          {d.pendingReviews > 0 && <Link to="/admin/reviews" className="notice notice--accent" style={{ marginTop: 12 }}><Icon name="star" />{d.pendingReviews} تقييم مستني مراجعة</Link>}
        </section>
      </div>
    </>
  );
}

/* ---------------- A2 · Orders ---------------- */
const NEXT_LABEL = { pending: 'أكّد الطلب وابعته للمطبخ', confirmed: 'ابدأ التحضير', preparing: 'جاهز', ready: { delivery: 'خرج للتوصيل', pickup: 'العميل استلم' }, out: 'تم التوصيل' };

export function OrderDetail({ order, flow, onChange, drivers }) {
  const { showToast } = useStore();
  const { user } = useAdmin();
  const [note, setNote] = useState(order.internal_note || '');
  const [busy, setBusy] = useState(false);
  useEffect(() => setNote(order.internal_note || ''), [order.id, order.internal_note]);
  const steps = flow[order.type];
  const next = steps[steps.indexOf(order.status) + 1];
  const nextLabel = typeof NEXT_LABEL[order.status] === 'object' ? NEXT_LABEL[order.status][order.type] : NEXT_LABEL[order.status];
  const canCancel = ['owner', 'manager', 'cashier'].includes(user.role);

  const act = async (fn, msg) => {
    setBusy(true);
    try { const o = await fn(); onChange(o); if (msg) showToast(msg); } catch (e) { showToast(e.message); } finally { setBusy(false); }
  };
  const advance = () => act(() => post(`/admin/orders/${order.id}/status`, { status: next }), `#${order.code} ← ${ORDER_STATUSES[next].label}`);
  const cancel = () => {
    const reason = window.prompt('سبب الإلغاء؟ (هيظهر للعميل)');
    if (reason && reason.trim().length >= 3) act(() => post(`/admin/orders/${order.id}/status`, { status: 'cancelled', reason }), `اتلغى الطلب #${order.code}`);
  };

  return (
    <section className="panel order-detail">
      <div className="row between wrap gap-md">
        <div>
          <h2 className="h2 row gap-sm wrap"><OrderNo id={order.code} /><Status status={order.status} /></h2>
          <span className="caption">{order.type === 'delivery' ? 'توصيل' : 'استلام من الفرع'} · {fmtDateTime(order.created_at)} · {order.late ? <b className="danger">متأخر {order.minutesAgo} د</b> : `من ${order.minutesAgo} د`}</span>
        </div>
        <div className="row gap-sm">
          <a href={telHref(order.phone)} className="btn btn--secondary btn--sm"><Icon name="phone" />اتصل بالعميل</a>
          <button type="button" className="btn btn--secondary btn--sm" onClick={() => window.print()}><Icon name="printer" />طباعة</button>
        </div>
      </div>
      {order.status !== 'cancelled' && (
        <ol className="flow-steps">
          {steps.map((s) => <li key={s} className={steps.indexOf(s) <= steps.indexOf(order.status) ? 'is-done' : ''}>{ORDER_STATUSES[s].label}</li>)}
        </ol>
      )}
      <div className="admin-grid-2 admin-grid-2--flat">
        <div className="stack gap-sm">
          <h3 className="h4">العميل</h3>
          <dl className="kv">
            <div><dt>الاسم</dt><dd>{order.name}</dd></div>
            <div><dt>الموبايل</dt><dd><a className="ltr" href={telHref(order.phone)}>{order.phone}</a></dd></div>
            {order.type === 'delivery' && <>
              <div><dt>المنطقة</dt><dd>{order.area}</dd></div>
              <div><dt>العنوان</dt><dd>{order.address}{order.landmark && <span className="caption d-block">{order.landmark}</span>}</dd></div>
              <div><dt>كود الاستلام</dt><dd className="ltr latin-display">{order.delivery_pin}</dd></div>
            </>}
            <div><dt>الدفع</dt><dd>كاش عند الاستلام</dd></div>
          </dl>
          {order.type === 'delivery' && drivers && !['delivered', 'cancelled'].includes(order.status) && (
            <div className="field">
              <label htmlFor="drv">المندوب</label>
              <select id="drv" className="select" value={order.driver_id || ''} disabled={busy || !canCancel} onChange={(e) => act(() => patch(`/admin/orders/${order.id}`, { driverId: e.target.value ? Number(e.target.value) : null }), 'اتعيّن المندوب')}>
                <option value="">— اختار مندوب —</option>
                {drivers.filter((d) => d.active).map((d) => <option key={d.id} value={d.id}>{d.name}{d.busy ? ` (معاه ${d.busy})` : ''}</option>)}
              </select>
            </div>
          )}
          {order.driver && ['delivered'].includes(order.status) && <p className="caption">المندوب: {order.driver.name}</p>}
        </div>
        <div className="stack gap-sm">
          <h3 className="h4">الأصناف</h3>
          <ul className="stack gap-xs">
            {order.items.map((i) => (
              <li key={i.id} className="body-s"><strong className="brand">{i.qty}×</strong> {i.name}{i.size_label && ` (${i.size_label})`} <span className="subtle">· {currency(i.line_total)}</span>
                {i.options.length > 0 && <span className="caption d-block">+ {i.options.map((o) => o.label).join('، ')}</span>}
                {i.note && <span className="caption d-block">“{i.note}”</span>}
              </li>
            ))}
          </ul>
          {order.notes && <div className="notice notice--accent"><Icon name="message" /><div>{order.notes}</div></div>}
          <dl className="summary">
            <div><dt>المجموع</dt><dd>{currency(order.subtotal)}</dd></div>
            {order.discount > 0 && <div className="success"><dt>خصم <span className="ltr">{order.coupon_code}</span></dt><dd>− {currency(order.discount)}</dd></div>}
            {order.type === 'delivery' && <div><dt>التوصيل</dt><dd>{currency(order.delivery_fee)}</dd></div>}
            <div className="summary__total"><dt>الإجمالي</dt><dd>{currency(order.total)}</dd></div>
          </dl>
        </div>
      </div>
      <div className="field">
        <label htmlFor="int-note">ملاحظة داخلية (للموظفين بس)</label>
        <div className="row gap-sm">
          <input id="int-note" className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="اكتب ملاحظة…" maxLength={500} />
          <button type="button" className="btn btn--secondary" disabled={busy || note === (order.internal_note || '')} onClick={() => act(() => patch(`/admin/orders/${order.id}`, { internalNote: note }), 'اتحفظت الملاحظة')}>حفظ</button>
        </div>
      </div>
      {!['delivered', 'cancelled'].includes(order.status) ? (
        <div className="row gap-md wrap">
          {canCancel && <button type="button" className="btn btn--danger-outline" disabled={busy} onClick={cancel}>إلغاء الطلب</button>}
          {next && <button type="button" className="btn btn--primary btn--lg grow" disabled={busy} onClick={advance}><Icon name="check" />{nextLabel}</button>}
        </div>
      ) : <Notice tone={order.status === 'delivered' ? 'success' : 'info'} icon="info">الطلب ده {ORDER_STATUSES[order.status].label}{order.cancel_reason ? ` — السبب: ${order.cancel_reason}` : ''}.</Notice>}
      <details className="caption">
        <summary>سجل الطلب</summary>
        <ul className="stack gap-xs" style={{ marginTop: 8 }}>{order.events.map((e, i) => <li key={i}>{fmtTime(e.at)} — {ORDER_STATUSES[e.status]?.label} · {e.by_name}</li>)}</ul>
      </details>
    </section>
  );
}

export function Orders() {
  const [params, setParams] = useSearchParams();
  const [filter, setFilter] = useState('open');
  const q = params.get('q') || '';
  const statusQ = filter === 'all' ? '' : filter === 'open' ? 'pending,confirmed,preparing,ready,out' : filter;
  const path = `/admin/orders?limit=150${statusQ ? `&status=${statusQ}` : ''}${q ? `&q=${encodeURIComponent(q)}` : ''}`;
  const { data, setData, error, loading, reload } = useApi(path);
  const { data: drivers } = useApi('/admin/drivers');
  const { can } = useAdmin();
  const selId = Number(params.get('id')) || null;

  useLive('order', (o) => {
    setData((d) => {
      if (!d) return d;
      const exists = d.orders.some((x) => x.id === o.id);
      const orders = exists ? d.orders.map((x) => (x.id === o.id ? o : x)) : [o, ...d.orders];
      return { ...d, orders };
    });
  });
  useEffect(() => { const t = setInterval(() => reload({ silent: true }), 60_000); return () => clearInterval(t); }, [reload]);

  const list = useMemo(() => {
    if (!data) return [];
    const st = statusQ ? statusQ.split(',') : null;
    return data.orders.filter((o) => !st || st.includes(o.status));
  }, [data, statusQ]);
  const sel = list.find((o) => o.id === selId) || data?.orders.find((o) => o.id === selId) || list[0];
  const select = (id) => { const p = new URLSearchParams(params); p.set('id', id); setParams(p, { replace: true }); };
  const replace = (o) => setData((d) => ({ ...d, orders: d.orders.map((x) => (x.id === o.id ? o : x)) }));

  const chips = [['open', 'المفتوحة'], ['pending', 'جديد'], ['preparing', 'بيتحضر'], ['ready', 'جاهز'], ['out', 'في الطريق'], ['delivered', 'اتسلّم'], ['cancelled', 'ملغي'], ['all', 'الكل']];
  return (
    <>
      <PageHead title="الطلبات" sub={q ? `نتايج البحث عن “${q}”` : 'بتتحدث لحظيًا مع كل طلب جديد'}>
        {q && <button type="button" className="btn btn--ghost btn--sm" onClick={() => { const p = new URLSearchParams(params); p.delete('q'); setParams(p); }}><Icon name="x" />امسح البحث</button>}
      </PageHead>
      <div className="chips" style={{ marginBottom: 16 }}>
        {chips.map(([k, l]) => <button key={k} type="button" className={`chip ${filter === k ? 'is-active' : ''}`} onClick={() => setFilter(k)}>{l}{data?.counts?.[k] != null && <span className="chip-count">{data.counts[k]}</span>}</button>)}
      </div>
      {error ? <ErrorState error={error} onRetry={reload} /> : loading && !data ? <Loading /> : (
        <div className="orders-layout">
          <ul className="order-list">
            {list.map((o) => (
              <li key={o.id}>
                <button type="button" className={`order-item ${sel?.id === o.id ? 'is-active' : ''} ${o.late ? 'is-late' : ''}`} onClick={() => select(o.id)}>
                  <div className="row between"><strong className="ltr">#{o.code}</strong><Status status={o.status} /></div>
                  <div className="row between body-s"><span>{o.name}</span><span className="muted">{o.type === 'delivery' ? 'توصيل' : 'استلام'} · {currency(o.total)}</span></div>
                  <span className={`caption row gap-xs ${o.late ? 'danger' : ''}`}><Icon name={o.late ? 'alert' : 'clock'} size={14} />{o.late ? `متأخر · من ${o.minutesAgo} د` : ago(o.created_at)}</span>
                </button>
              </li>
            ))}
            {!list.length && <li className="caption" style={{ padding: 24, textAlign: 'center' }}>مفيش طلبات هنا</li>}
          </ul>
          {sel ? <OrderDetail order={sel} flow={data.flow} onChange={replace} drivers={can('delivery') ? drivers : null} /> : <div className="panel caption" style={{ textAlign: 'center', padding: 48 }}>اختار طلب عشان تشوف تفاصيله</div>}
        </div>
      )}
    </>
  );
}

/* ---------------- A3 · Kitchen display ---------------- */
export function Kitchen() {
  const { data, setData, error, reload } = useApi('/admin/orders?status=pending,confirmed,preparing,ready&limit=100');
  const { showToast } = useStore();
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t); }, []);
  useEffect(() => { const t = setInterval(() => reload({ silent: true }), 60_000); return () => clearInterval(t); }, [reload]);
  useLive('order', (o) => setData((d) => {
    if (!d) return d;
    const rest = d.orders.filter((x) => x.id !== o.id);
    return { ...d, orders: ['pending', 'confirmed', 'preparing', 'ready'].includes(o.status) ? [o, ...rest] : rest };
  }));

  const move = async (o, to) => {
    try {
      const u = await post(`/admin/orders/${o.id}/status`, { status: to });
      setData((d) => ({ ...d, orders: d.orders.map((x) => (x.id === u.id ? u : x)).filter((x) => ['pending', 'confirmed', 'preparing', 'ready'].includes(x.status)) }));
    } catch (e) { showToast(e.message); reload({ silent: true }); }
  };
  const cols = [
    { keys: ['pending', 'confirmed'], title: 'جديد', tone: 'red' },
    { keys: ['preparing'], title: 'بيتحضر', tone: 'yellow' },
    { keys: ['ready'], title: 'جاهز', tone: 'green' },
  ];
  const action = (o) => {
    if (o.status === 'pending') return ['أكّد وابدأ', 'confirmed', 'primary'];
    if (o.status === 'confirmed') return ['ابدأ التحضير', 'preparing', 'primary'];
    if (o.status === 'preparing') return ['جاهز', 'ready', 'dark'];
    return null;
  };
  const orders = [...(data?.orders || [])].sort((a, b) => a.id - b.id);
  return (
    <div className="kds">
      <div className="kds__top">
        <h1 className="row gap-sm h2"><Icon name="chef" style={{ color: 'var(--yellow-400)' }} />شاشة المطبخ</h1>
        <span className="kds__chip"><Icon name="receipt" size={16} />{orders.length} طلب مفتوح</span>
        <strong className="kds__clock latin-display">{now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' })}</strong>
      </div>
      {error && <ErrorState error={error} onRetry={reload} />}
      <div className="kds__cols">
        {cols.map((c) => {
          const items = orders.filter((o) => c.keys.includes(o.status));
          return (
            <section key={c.title} className="kds__col">
              <h2 className="kds__col-head"><span>{c.title}</span><span className={`kds__count kds__count--${c.tone}`}>{items.length}</span></h2>
              {items.map((o) => {
                const a = action(o);
                return (
                  <article key={o.id} className={`kds-card ${o.late ? 'is-late' : ''}`}>
                    <div className="row between">
                      <strong className="latin-display kds-card__no ltr">#{o.code}</strong>
                      <span className={`kds-card__time ${o.late ? 'is-late' : ''}`}><Icon name={o.late ? 'alert' : 'clock'} size={14} />{o.minutesAgo} د</span>
                    </div>
                    <span className="caption">{o.type === 'delivery' ? 'توصيل' : 'استلام من الفرع'}{o.status === 'confirmed' && ' · مؤكد'}</span>
                    <ul className="kds-card__items">
                      {o.items.map((i) => <li key={i.id}><b>{i.qty}×</b> {i.name}{i.size_label && ` (${i.size_label})`}{(i.options.length > 0 || i.note) && <small>{[i.options.map((x) => x.label).join('، '), i.note].filter(Boolean).join(' — ')}</small>}</li>)}
                    </ul>
                    {o.notes && <div className="kds-card__note">{o.notes}</div>}
                    {a ? <button type="button" className={`btn btn--${a[2]} btn--lg btn--block`} onClick={() => move(o, a[1])}>{a[0]}</button>
                      : <span className="caption text-center">{o.type === 'delivery' ? 'مستني المندوب' : 'مستني العميل'}</span>}
                  </article>
                );
              })}
              {!items.length && <p className="kds__empty">مفيش طلبات</p>}
            </section>
          );
        })}
      </div>
      <Link to="/admin" className="kds__exit"><Icon name="arrowRight" size={16} />رجوع للوحة التحكم</Link>
    </div>
  );
}
