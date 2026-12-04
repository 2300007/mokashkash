import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import { ErrorState, Loading, Notice, Status, Toggle } from '../../components/ui.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { del, patch, post, put } from '../../lib/api.js';
import { ago, currency, fmtDate, fmtDateTime } from '../../lib/constants.js';
import useApi from '../../lib/useApi.js';
import { PageHead, useAdmin, useLive } from './AdminLayout.jsx';

const Stars = ({ n }) => (
  <span className="mini-stars" aria-label={`${n} من 5`}>{[1, 2, 3, 4, 5].map((i) => <Icon key={i} name={i <= n ? 'starFill' : 'star'} size={14} />)}</span>
);
const Empty = ({ children }) => <p className="caption" style={{ padding: 32, textAlign: 'center' }}>{children}</p>;
const guard = (state) => (state.error ? <ErrorState error={state.error} onRetry={state.reload} /> : (state.loading || !state.data) ? <Loading /> : null);
function useRun() {
  const { showToast } = useStore();
  return async (fn, msg) => {
    try { const r = await fn(); if (msg) showToast(msg); return r ?? true; } catch (e) { showToast(e.message); return null; }
  };
}

/* ---------------- A8 · Offers & coupons ---------------- */
const EMPTY_COUPON = { code: '', type: 'percent', value: '', min_order: '', max_discount: '', usage_limit: '', ends_at: '', description: '', active: true };
export function OffersAdmin() {
  const s = useApi('/admin/coupons');
  const runIt = useRun();
  const [form, setForm] = useState(null);
  const [err, setErr] = useState('');
  const g = guard(s); if (g) return g;
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const save = async (e) => {
    e.preventDefault(); setErr('');
    try {
      if (form.isEdit) await put(`/admin/coupons/${form.code}`, form); else await post('/admin/coupons', form);
      setForm(null); s.reload({ silent: true });
    } catch (e2) { setErr(e2.message); }
  };
  const toggle = (c, v) => runIt(() => put(`/admin/coupons/${c.code}`, { active: v }), v ? 'الكوبون اتفعّل' : 'الكوبون اتوقف').then((r) => r && s.reload({ silent: true }));
  const remove = (c) => window.confirm(`تمسح الكوبون ${c.code}؟`) && runIt(() => del(`/admin/coupons/${c.code}`), 'اتمسح').then((r) => r && s.reload({ silent: true }));
  return (
    <>
      <PageHead title="العروض والكوبونات" sub="أول كوبون مفعّل بيظهر كبانر في الصفحة الرئيسية وصفحة العروض">
        <button type="button" className="btn btn--primary" onClick={() => { setErr(''); setForm({ ...EMPTY_COUPON }); }}><Icon name="plus" />كوبون جديد</button>
      </PageHead>
      {form && (
        <form className="panel stack gap-md" onSubmit={save}>
          <h2 className="h4">{form.isEdit ? `تعديل ${form.code}` : 'كوبون جديد'}</h2>
          {err && <Notice tone="danger" icon="alert">{err}</Notice>}
          <div className="form-grid">
            <div className="field"><label htmlFor="cc">الكود *</label><input id="cc" className="input" dir="ltr" value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))} disabled={form.isEdit} required placeholder="MOK10" /></div>
            <div className="field"><label htmlFor="cd">الوصف (بيظهر للعميل)</label><input id="cd" className="input" value={form.description || ''} onChange={set('description')} placeholder="خصم 10% على طلبك فوق 200 ج.م" /></div>
            <div className="field"><label htmlFor="ct">نوع الخصم</label><select id="ct" className="select" value={form.type} onChange={set('type')}><option value="percent">نسبة %</option><option value="fixed">مبلغ ثابت</option></select></div>
            <div className="field"><label htmlFor="cv">القيمة *</label><input id="cv" className="input" type="number" min="1" value={form.value} onChange={set('value')} required /></div>
            <div className="field"><label htmlFor="cm">الحد الأدنى للطلب</label><input id="cm" className="input" type="number" min="0" value={form.min_order ?? ''} onChange={set('min_order')} /></div>
            {form.type === 'percent' && <div className="field"><label htmlFor="cx">أقصى خصم (ج.م)</label><input id="cx" className="input" type="number" min="1" value={form.max_discount ?? ''} onChange={set('max_discount')} placeholder="من غير حد" /></div>}
            <div className="field"><label htmlFor="cl">عدد مرات الاستخدام</label><input id="cl" className="input" type="number" min="1" value={form.usage_limit ?? ''} onChange={set('usage_limit')} placeholder="مفتوح" /></div>
            <div className="field"><label htmlFor="ce">ينتهي يوم</label><input id="ce" className="input" type="date" value={form.ends_at || ''} onChange={set('ends_at')} /></div>
          </div>
          <div className="row gap-sm"><button type="submit" className="btn btn--primary"><Icon name="check" />حفظ</button><button type="button" className="btn btn--secondary" onClick={() => setForm(null)}>إلغاء</button></div>
        </form>
      )}
      <div className="panel panel--flush">
        <table className="table">
          <thead><tr><th>الكود</th><th>الخصم</th><th>الحد الأدنى</th><th>الاستخدام</th><th>ينتهي</th><th>مفعّل</th><th aria-label="إجراءات" /></tr></thead>
          <tbody>
            {s.data.map((c) => (
              <tr key={c.code} className={!c.active ? 'is-muted' : ''}>
                <td><strong className="latin-display ltr">{c.code}</strong>{c.description && <span className="caption d-block">{c.description}</span>}</td>
                <td>{c.type === 'percent' ? `${c.value}%${c.max_discount ? ` (حد ${c.max_discount})` : ''}` : currency(c.value)}</td>
                <td>{c.min_order ? currency(c.min_order) : '—'}</td>
                <td style={{ minWidth: 120 }}>{c.usage_limit ? <><div className="meter"><span style={{ width: `${Math.min(100, (c.used / c.usage_limit) * 100)}%` }} /></div><span className="caption">{c.used} / {c.usage_limit}</span></> : <span className="caption">{c.used} مرة</span>}</td>
                <td className="caption">{c.ends_at ? fmtDate(c.ends_at) : 'مفتوح'}</td>
                <td><Toggle checked={!!c.active} onChange={(v) => toggle(c, v)} label={`تفعيل ${c.code}`} /></td>
                <td><div className="row gap-xs">
                  <button type="button" className="icon-btn" aria-label={`تعديل ${c.code}`} onClick={() => { setErr(''); setForm({ ...c, ends_at: c.ends_at?.slice(0, 10) || '', isEdit: true }); }}><Icon name="pencil" size={18} /></button>
                  <button type="button" className="icon-btn" aria-label={`مسح ${c.code}`} onClick={() => remove(c)}><Icon name="trash" size={18} /></button>
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!s.data.length && <Empty>مفيش كوبونات لسه — اعمل أول واحد.</Empty>}
      </div>
    </>
  );
}

/* ---------------- A9 · Customers & messages ---------------- */
export function Customers() {
  const { user } = useAdmin();
  const runIt = useRun();
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const s = useApi(`/admin/customers${query ? `?q=${encodeURIComponent(query)}` : ''}`);
  const m = useApi('/admin/messages');
  useLive('notification', (n) => n?.type === 'message' && m.reload({ silent: true }));
  const g = guard(s); if (g) return g;
  const canBlock = ['owner', 'manager'].includes(user.role);
  const update = (c, body, msg) => runIt(() => patch(`/admin/customers/${c.id}`, body), msg).then((r) => r && s.setData((d) => ({ ...d, customers: d.customers.map((x) => (x.id === c.id ? r : x)) })));
  const st = s.data.stats;
  return (
    <>
      <PageHead title="العملاء" sub="العميل بيتسجل تلقائيًا مع أول طلب برقم موبايله" />
      <div className="kpi-grid kpi-grid--3">
        <div className="kpi-card"><span className="body-s muted">كل العملاء</span><strong className="kpi">{st.total}</strong></div>
        <div className="kpi-card"><span className="body-s muted">طلبوا آخر 30 يوم</span><strong className="kpi">{st.month}</strong></div>
        <div className="kpi-card"><span className="body-s muted">عملاء متكررين (طلبين+)</span><strong className="kpi">{st.total ? Math.round((st.repeat / st.total) * 100) : 0}%</strong></div>
      </div>
      <form className="toolbar" onSubmit={(e) => { e.preventDefault(); setQuery(q.trim()); }}>
        <label className="admin-search admin-search--light"><Icon name="search" size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="دوّر بالاسم أو الموبايل" aria-label="دوّر بالاسم أو الموبايل" /></label>
      </form>
      <div className="panel panel--flush">
        <div className="table-scroll">
          <table className="table">
            <thead><tr><th>العميل</th><th>الموبايل</th><th>الطلبات</th><th>إجمالي الإنفاق</th><th>آخر طلب</th><th>ملاحظات</th>{canBlock && <th>محظور</th>}</tr></thead>
            <tbody>
              {s.data.customers.map((c) => (
                <tr key={c.id} className={c.blocked ? 'is-muted' : ''}>
                  <td><strong>{c.name}</strong></td>
                  <td className="ltr"><a href={`tel:${c.phone}`}>{c.phone}</a></td>
                  <td>{c.orders_count}{c.all_orders > c.orders_count && <span className="caption"> (من {c.all_orders})</span>}</td>
                  <td>{currency(c.total_spent)}</td>
                  <td className="caption">{c.last_order_at ? ago(c.last_order_at) : '—'}</td>
                  <td><input className="input input--sm" defaultValue={c.notes || ''} placeholder="—" aria-label={`ملاحظات ${c.name}`} onBlur={(e) => e.target.value !== (c.notes || '') && update(c, { notes: e.target.value }, 'اتحفظت الملاحظة')} /></td>
                  {canBlock && <td><Toggle checked={!!c.blocked} onChange={(v) => (!v || window.confirm(`تحظر ${c.name}؟ مش هيقدر يطلب أونلاين.`)) && update(c, { blocked: v }, v ? 'اتحظر' : 'اتفك الحظر')} label={`حظر ${c.name}`} /></td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!s.data.customers.length && <Empty>{query ? 'مفيش نتايج' : 'لسه مفيش عملاء — أول طلب هيظهر هنا.'}</Empty>}
      </div>
      <section className="panel stack gap-md">
        <h2 className="h4">رسائل «تواصل معنا»</h2>
        {!m.data?.length && <p className="caption">مفيش رسائل.</p>}
        {m.data?.map((x) => (
          <div key={x.id} className={`row gap-md driver-row ${x.handled ? 'is-muted' : ''}`}>
            <div className="grow"><strong>{x.name}</strong> · <a className="ltr" href={`tel:${x.phone}`}>{x.phone}</a><p className="body-s">{x.message}</p><span className="caption">{fmtDateTime(x.created_at)}</span></div>
            <button type="button" className={`btn btn--sm ${x.handled ? 'btn--ghost' : 'btn--secondary'}`} onClick={() => runIt(() => patch(`/admin/messages/${x.id}`, { handled: !x.handled })).then((r) => r && m.reload({ silent: true }))}>
              <Icon name="check" />{x.handled ? 'اتردّ عليها' : 'علّم إنها اتردّ عليها'}
            </button>
          </div>
        ))}
      </section>
    </>
  );
}

/* ---------------- A10 · Reviews moderation ---------------- */
export function Reviews() {
  const s = useApi('/admin/reviews');
  const runIt = useRun();
  const [reply, setReply] = useState({});
  useLive('notification', (n) => n?.type === 'review' && s.reload({ silent: true }));
  const g = guard(s); if (g) return g;
  const label = { pending: ['محتاج مراجعة', 'badge--warning'], published: ['منشور', 'badge--discount'], hidden: ['مخفي', 'badge--muted'] };
  const update = (r, body, msg) => runIt(() => patch(`/admin/reviews/${r.id}`, body), msg).then((ok) => ok && s.reload({ silent: true }));
  return (
    <>
      <PageHead title="التقييمات" sub="كل تقييم جاي من طلب حقيقي اتسلّم — العميل بيقيّم مرة واحدة بس" />
      {!s.data.length && <div className="panel"><Empty>لسه مفيش تقييمات. العميل بيقدر يقيّم من صفحة تتبع الطلب بعد التسليم.</Empty></div>}
      <div className="stack gap-md">
        {s.data.map((r) => (
          <article key={r.id} className="panel stack gap-sm">
            <div className="row between wrap gap-sm">
              <strong>{r.customer} · طلب <Link to={`/admin/orders?id=${r.order_id}`} className="ltr brand">#{r.code}</Link></strong>
              <span className={`badge ${label[r.status][1]}`}>{label[r.status][0]}</span>
            </div>
            <div className="row gap-xl wrap body-s">
              <span className="row gap-xs">المطعم <Stars n={r.restaurant} /></span>
              {r.delivery && <span className="row gap-xs">التوصيل <Stars n={r.delivery} /></span>}
              {r.products.map((p) => <span key={p.name} className="row gap-xs">{p.name} <Stars n={p.stars} /></span>)}
            </div>
            {r.text && <p>“{r.text}”</p>}
            {r.reply && <p className="body-s muted">ردّنا: {r.reply}</p>}
            <div className="row gap-sm wrap">
              <input className="input input--sm grow" placeholder="اكتب رد (اختياري)" value={reply[r.id] ?? ''} onChange={(e) => setReply((x) => ({ ...x, [r.id]: e.target.value }))} aria-label="الرد" />
              {reply[r.id]?.trim() && <button type="button" className="btn btn--secondary btn--sm" onClick={() => update(r, { reply: reply[r.id].trim() }, 'اتحفظ الرد').then(() => setReply((x) => ({ ...x, [r.id]: '' })))}><Icon name="message" />حفظ الرد</button>}
            </div>
            <div className="row between wrap gap-sm">
              <span className="caption">{fmtDateTime(r.created_at)}</span>
              <div className="row gap-sm">
                {r.status !== 'hidden' && <button type="button" className="btn btn--secondary btn--sm" onClick={() => update(r, { status: 'hidden' }, 'اتخفى التقييم')}><Icon name="eyeOff" />إخفاء</button>}
                {r.status !== 'published' && <button type="button" className="btn btn--primary btn--sm" onClick={() => update(r, { status: 'published' }, 'اتنشر التقييم')}><Icon name="check" />نشر</button>}
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

/* ---------------- A11 · Delivery & drivers ---------------- */
export function Delivery() {
  const { can } = useAdmin();
  const runIt = useRun();
  const d = useApi('/admin/drivers');
  const o = useApi('/admin/orders?status=ready,out&limit=100');
  useLive('order', () => { o.reload({ silent: true }); d.reload({ silent: true }); });
  const g = guard(d) || guard(o); if (g) return g;
  const list = o.data.orders.filter((x) => x.type === 'delivery');
  const addDriver = async () => {
    const name = window.prompt('اسم المندوب؟'); if (!name?.trim()) return;
    const phone = window.prompt('رقم موبايله؟'); if (!phone?.trim()) return;
    if (await runIt(() => post('/admin/drivers', { name: name.trim(), phone }), 'اتضاف المندوب')) d.reload({ silent: true });
  };
  const assign = async (order, driverId) => { if (await runIt(() => patch(`/admin/orders/${order.id}`, { driverId: driverId ? Number(driverId) : null }), 'اتعيّن المندوب')) o.reload({ silent: true }); };
  const advance = async (order, status) => { if (await runIt(() => post(`/admin/orders/${order.id}/status`, { status }), status === 'out' ? 'الطلب خرج' : 'اتسلّم')) { o.reload({ silent: true }); d.reload({ silent: true }); } };
  const deliver = async (order) => {
    const pin = window.prompt(`اكتب كود التسليم (4 أرقام) اللي مع العميل ${order.name}:`);
    if (pin == null) return;
    if (await runIt(() => post(`/admin/orders/${order.id}/status`, { status: 'delivered', pin: pin.trim() }), 'اتسلّم الطلب ✓')) { o.reload({ silent: true }); d.reload({ silent: true }); }
  };
  return (
    <>
      <PageHead title="التوصيل والمناديب">{can('catalog') && <button type="button" className="btn btn--primary" onClick={addDriver}><Icon name="plus" />مندوب جديد</button>}</PageHead>
      <div className="admin-grid-2">
        <section className="panel stack gap-md">
          <h2 className="h4">المناديب</h2>
          {!d.data.length && <p className="caption">ضيف المناديب عشان تقدر تعيّنهم على الطلبات.</p>}
          {d.data.map((x) => (
            <div key={x.id} className={`row gap-md driver-row ${!x.active ? 'is-muted' : ''}`}>
              <span className="avatar avatar--sm">{x.name[0]}</span>
              <div className="grow"><strong>{x.name}</strong><a className="caption d-block ltr" href={`tel:${x.phone}`}>{x.phone}</a></div>
              <span className="caption">{x.today} مشوار آخر 24 ساعة</span>
              <span className={`badge ${x.busy ? 'badge--featured' : x.active ? 'badge--discount' : 'badge--muted'}`}>{x.busy ? `في مشوار (${x.busy})` : x.active ? 'متاح' : 'خارج الشيفت'}</span>
              {can('catalog') && <Toggle checked={!!x.active} onChange={(v) => runIt(() => patch(`/admin/drivers/${x.id}`, { active: v })).then((r) => r && d.reload({ silent: true }))} label={`شيفت ${x.name}`} />}
            </div>
          ))}
        </section>
        <section className="panel stack gap-md">
          <h2 className="h4">طلبات توصيل جاهزة / في الطريق</h2>
          {!list.length && <p className="caption">مفيش طلبات توصيل جاهزة دلوقتي.</p>}
          {list.map((x) => (
            <div key={x.id} className="stack gap-xs driver-row">
              <div className="row gap-md wrap">
                <Link to={`/admin/orders?id=${x.id}`} className="ltr brand"><strong>#{x.code}</strong></Link>
                <span className="grow body-s">{x.name} · {x.area}{x.address ? ` · ${x.address}` : ''}</span>
                <Status status={x.status} />
              </div>
              <div className="row gap-sm wrap">
                <select className="select select--sm" aria-label="عيّن مندوب" value={x.driver_id || ''} onChange={(e) => assign(x, e.target.value)} disabled={x.status === 'out'}>
                  <option value="">عيّن مندوب</option>{d.data.filter((y) => y.active).map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}
                </select>
                {x.status === 'ready' && <button type="button" className="btn btn--primary btn--sm" disabled={!x.driver_id} onClick={() => advance(x, 'out')}><Icon name="bike" />خرج للتوصيل</button>}
                {x.status === 'out' && <button type="button" className="btn btn--primary btn--sm" onClick={() => deliver(x)}><Icon name="check" />تم التسليم</button>}
                <span className="caption">{currency(x.total)} كاش</span>
              </div>
            </div>
          ))}
        </section>
      </div>
      <p className="caption">رسوم ومواعيد مناطق التوصيل بتتعدل من <Link to="/admin/settings" className="brand">الإعدادات</Link>.</p>
    </>
  );
}

/* ---------------- A12 · Reports ---------------- */
const isoDay = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export function Reports() {
  const [range, setRange] = useState(() => { const t = new Date(); return { from: isoDay(new Date(t.getTime() - 6 * 86400000)), to: isoDay(t) }; });
  const s = useApi(`/admin/reports?from=${range.from}&to=${range.to}`);
  const g = guard(s); if (g) return g;
  const r = s.data;
  const max = Math.max(1, ...r.days.map((d) => d.sales));
  const splitTotal = r.split.delivery + r.split.pickup;
  const pct = (n) => (splitTotal ? Math.round((n / splitTotal) * 100) : 0);
  const preset = (days) => { const t = new Date(); setRange({ from: isoDay(new Date(t.getTime() - (days - 1) * 86400000)), to: isoDay(t) }); };
  const exportCsv = () => {
    const rows = [['التاريخ', 'عدد الطلبات', 'المبيعات'], ...r.days.map((d) => [d.date, d.count, d.sales])];
    const blob = new Blob(['﻿' + rows.map((x) => x.join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `mokashkash-${r.from}_${r.to}.csv`; a.click(); URL.revokeObjectURL(a.href);
  };
  return (
    <>
      <PageHead title="التقارير" sub={`من ${r.from} لـ ${r.to} · الطلبات الملغية مش محسوبة في المبيعات`}>
        <button type="button" className="btn btn--secondary btn--sm" onClick={() => preset(1)}>النهارده</button>
        <button type="button" className="btn btn--secondary btn--sm" onClick={() => preset(7)}>7 أيام</button>
        <button type="button" className="btn btn--secondary btn--sm" onClick={() => preset(30)}>30 يوم</button>
        <input type="date" className="input input--sm" aria-label="من" value={range.from} max={range.to} onChange={(e) => e.target.value && setRange((x) => ({ ...x, from: e.target.value }))} />
        <input type="date" className="input input--sm" aria-label="لحد" value={range.to} min={range.from} onChange={(e) => e.target.value && setRange((x) => ({ ...x, to: e.target.value }))} />
        <button type="button" className="btn btn--dark btn--sm" onClick={exportCsv}><Icon name="upload" />تصدير CSV</button>
      </PageHead>
      <div className="kpi-grid">
        <div className="kpi-card"><span className="body-s muted">إجمالي المبيعات</span><strong className="kpi">{currency(r.summary.sales)}</strong></div>
        <div className="kpi-card"><span className="body-s muted">عدد الطلبات</span><strong className="kpi">{r.summary.count}</strong></div>
        <div className="kpi-card"><span className="body-s muted">متوسط الطلب</span><strong className="kpi">{currency(r.summary.avg)}</strong></div>
        <div className="kpi-card"><span className="body-s muted">ملغي</span><strong className="kpi">{r.summary.cancelled}{r.summary.all ? <span className="caption"> ({Math.round((r.summary.cancelled / r.summary.all) * 100)}%)</span> : null}</strong></div>
      </div>
      <div className="admin-grid-2">
        <section className="panel">
          <div className="panel__head"><h2 className="h4">المبيعات اليومية</h2><span className="caption">ج.م</span></div>
          {r.summary.all === 0 ? <Empty>مفيش طلبات في الفترة دي</Empty> : (
            <div className="bars bars--wide" role="img" aria-label="المبيعات اليومية">
              {r.days.map((d) => (
                <div key={d.date} className="bars__col" title={`${d.date}: ${currency(d.sales)} · ${d.count} طلب`}>
                  <span className="bars__val">{d.sales >= 1000 ? `${(d.sales / 1000).toFixed(1)}k` : d.sales || ''}</span>
                  <span className="bars__bar" style={{ height: `${(d.sales / max) * 100}%` }} />
                  <span className="bars__label">{d.date.slice(5)}</span>
                </div>
              ))}
            </div>
          )}
        </section>
        <section className="panel stack gap-md">
          <div className="panel__head"><h2 className="h4">توصيل مقابل استلام</h2></div>
          {splitTotal ? <div className="split-bar">{r.split.delivery > 0 && <span style={{ width: `${pct(r.split.delivery)}%` }}>توصيل {pct(r.split.delivery)}%</span>}{r.split.pickup > 0 && <span style={{ width: `${pct(r.split.pickup)}%` }}>استلام {pct(r.split.pickup)}%</span>}</div> : <p className="caption">—</p>}
          <div className="row gap-xl wrap body-s">
            <span>رسوم توصيل: <strong>{currency(r.deliveryFees)}</strong></span>
            <span>خصومات: <strong>{currency(r.discounts)}</strong></span>
            <span>متوسط وقت التحضير: <strong>{r.prepMinutes != null ? `${r.prepMinutes} دقيقة` : '—'}</strong></span>
          </div>
          <h3 className="h4" style={{ marginTop: 12 }}>الأصناف الأكثر مبيعًا</h3>
          {!r.topItems.length && <p className="caption">—</p>}
          <ol className="rank-list">
            {r.topItems.map((t, i) => <li key={t.name}><span className="rank-list__n">{i + 1}</span><span className="grow">{t.name}</span><span className="caption">{t.qty} قطعة</span><strong>{currency(t.revenue)}</strong></li>)}
          </ol>
          {r.byZone.length > 0 && <>
            <h3 className="h4" style={{ marginTop: 12 }}>الطلبات حسب المنطقة</h3>
            <ol className="rank-list">{[...r.byZone].sort((a, b) => b.count - a.count).map((z, i) => <li key={z.area}><span className="rank-list__n">{i + 1}</span><span className="grow">{z.area}</span><strong>{z.count}</strong></li>)}</ol>
          </>}
        </section>
      </div>
    </>
  );
}

/* ---------------- A13 · Staff & permissions ---------------- */
const PERM_LABELS = {
  dashboard: 'لوحة التحكم', orders: 'الطلبات', kitchen: 'شاشة المطبخ', delivery: 'التوصيل', catalog: 'المنيو والأقسام', inventory: 'المخزون',
  offers: 'العروض', customers: 'العملاء', reviews: 'التقييمات', reports: 'التقارير', cms: 'محتوى الموقع', staff: 'الموظفين', settings: 'الإعدادات', logs: 'سجل النشاط',
};
export function Staff() {
  const { user } = useAdmin();
  const s = useApi('/admin/staff');
  const runIt = useRun();
  const [form, setForm] = useState(null);
  const [err, setErr] = useState('');
  const g = guard(s); if (g) return g;
  const { users, roles, permissions } = s.data;
  const save = async (e) => {
    e.preventDefault(); setErr('');
    try { await post('/admin/staff', form); setForm(null); s.reload({ silent: true }); } catch (e2) { setErr(e2.message); }
  };
  const update = (u, body, msg) => runIt(() => put(`/admin/staff/${u.id}`, body), msg).then((r) => r && s.reload({ silent: true }));
  const resetPw = (u) => {
    const pw = window.prompt(`باسورد جديد لـ ${u.name} (8 حروف على الأقل):`);
    if (pw) update(u, { password: pw }, 'اتغيّر الباسورد — هيحتاج يدخل تاني');
  };
  return (
    <>
      <PageHead title="الموظفين والصلاحيات" sub="كل موظف بيدخل بإيميله وباسورده، وبيشوف بس الأقسام المسموحة لدوره">
        <Link to="/admin/logs" className="btn btn--secondary btn--sm"><Icon name="activity" />سجل النشاط</Link>
        <button type="button" className="btn btn--primary" onClick={() => { setErr(''); setForm({ name: '', email: '', role: 'cashier', password: '' }); }}><Icon name="plus" />موظف جديد</button>
      </PageHead>
      {form && (
        <form className="panel stack gap-md" onSubmit={save}>
          <h2 className="h4">موظف جديد</h2>
          {err && <Notice tone="danger" icon="alert">{err}</Notice>}
          <div className="form-grid">
            <div className="field"><label htmlFor="sn">الاسم *</label><input id="sn" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
            <div className="field"><label htmlFor="se">الإيميل *</label><input id="se" className="input" dir="ltr" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
            <div className="field"><label htmlFor="sr">الدور</label><select id="sr" className="select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{Object.entries(roles).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
            <div className="field"><label htmlFor="sp">باسورد مبدئي *</label><input id="sp" className="input" dir="ltr" type="text" minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /><span className="field-helper">ابعته للموظف، ويقدر يغيّره من الإعدادات</span></div>
          </div>
          <div className="row gap-sm"><button type="submit" className="btn btn--primary"><Icon name="check" />إضافة</button><button type="button" className="btn btn--secondary" onClick={() => setForm(null)}>إلغاء</button></div>
        </form>
      )}
      <div className="panel panel--flush">
        <div className="table-scroll">
          <table className="table">
            <thead><tr><th>الموظف</th><th>الدور</th><th>الإيميل</th><th>آخر نشاط</th><th>مفعّل</th><th aria-label="إجراءات" /></tr></thead>
            <tbody>{users.map((u) => (
              <tr key={u.id} className={!u.active ? 'is-muted' : ''}>
                <td><div className="row gap-sm"><span className="avatar avatar--sm">{u.name[0]}</span><strong>{u.name}</strong>{u.id === user.id && <span className="caption">(إنت)</span>}</div></td>
                <td><select className="select select--sm" aria-label={`دور ${u.name}`} value={u.role} disabled={u.id === user.id} onChange={(e) => update(u, { role: e.target.value }, 'اتغيّر الدور')}>{Object.entries(roles).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></td>
                <td className="caption ltr">{u.email}</td>
                <td className="caption">{u.last_seen ? ago(u.last_seen) : 'لسه ما دخلش'}</td>
                <td><Toggle checked={!!u.active} disabled={u.id === user.id} onChange={(v) => update(u, { active: v }, v ? 'اتفعّل' : 'اتوقف الحساب')} label={`تفعيل ${u.name}`} /></td>
                <td>{u.id !== user.id && <button type="button" className="btn btn--ghost btn--sm" onClick={() => resetPw(u)}><Icon name="lock" />باسورد جديد</button>}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </div>
      <section className="panel stack gap-md">
        <h2 className="h4">مصفوفة الصلاحيات</h2>
        <div className="table-scroll">
          <table className="table table--matrix">
            <thead><tr><th>القسم</th>{Object.entries(roles).map(([k, v]) => <th key={k}>{v}</th>)}</tr></thead>
            <tbody>{Object.entries(permissions).map(([p, allowed]) => (
              <tr key={p}><td>{PERM_LABELS[p] || p}</td>{Object.keys(roles).map((k) => <td key={k}>{allowed.includes(k) ? <Icon name="check" size={18} className="success" /> : <span className="subtle">—</span>}</td>)}</tr>
            ))}</tbody>
          </table>
        </div>
      </section>
    </>
  );
}

/* ---------------- A14 · Settings ---------------- */
function ChangePassword() {
  const runIt = useRun();
  const { logout } = useAdmin();
  const [f, setF] = useState({ current: '', next: '' });
  const submit = async (e) => {
    e.preventDefault();
    if (await runIt(() => post('/admin/auth/password', f), 'اتغيّر الباسورد — ادخل تاني بالباسورد الجديد')) logout();
  };
  return (
    <form className="panel stack gap-md" onSubmit={submit}>
      <h2 className="h4">تغيير الباسورد بتاعك</h2>
      <div className="field"><label htmlFor="pw1">الباسورد الحالي</label><input id="pw1" className="input" dir="ltr" type="password" autoComplete="current-password" value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} required /></div>
      <div className="field"><label htmlFor="pw2">الباسورد الجديد (8 حروف على الأقل)</label><input id="pw2" className="input" dir="ltr" type="password" autoComplete="new-password" minLength={8} value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} required /></div>
      <button type="submit" className="btn btn--secondary"><Icon name="lock" />غيّر الباسورد</button>
    </form>
  );
}

export function Settings() {
  const { can } = useAdmin();
  const { reloadBoot } = useStore();
  const runIt = useRun();
  const s = useApi('/admin/settings');
  const [r, setR] = useState(null);
  const [o, setO] = useState(null);
  const [zones, setZones] = useState(null);
  useEffect(() => {
    if (!s.data) return;
    setR({ ...s.data.restaurant, phonesText: (s.data.restaurant.phones || []).join('\n') });
    setO({ ...s.data.ordering, useHours: !!s.data.ordering.hours, open_: s.data.ordering.hours?.open || '12:00', close_: s.data.ordering.hours?.close || '02:00' });
    setZones(s.data.zones.map((z) => ({ ...z })));
  }, [s.data]);
  const g = guard(s); if (g) return g;
  if (!can('settings')) {
    return (<><PageHead title="الإعدادات" /><div className="admin-grid-2"><ChangePassword /></div></>);
  }
  if (!r || !o || !zones) return <Loading />;
  const setup = s.data.setup || {};

  const saveRestaurant = async () => {
    const body = { name: r.name, branchName: r.branchName, address: r.address, shortAddress: r.shortAddress, mapsQuery: r.mapsQuery, whatsapp: r.whatsapp.replace(/\D/g, ''), phones: r.phonesText.split('\n').map((x) => x.trim()).filter(Boolean), social: r.social };
    if (await runIt(() => put('/admin/settings/restaurant', body), 'اتحفظت بيانات المطعم')) { reloadBoot(); s.reload({ silent: true }); }
  };
  const saveOrdering = async () => {
    const body = { hours: o.useHours ? { open: o.open_, close: o.close_ } : null, hoursText: o.hoursText, minOrder: Number(o.minOrder) || 0, allowCustomerCancel: o.allowCustomerCancel, pickupEta: [Number(o.pickupEta[0]) || 15, Number(o.pickupEta[1]) || 25] };
    if (await runIt(() => put('/admin/settings/ordering', body), 'اتحفظت إعدادات الطلب')) { reloadBoot(); s.reload({ silent: true }); }
  };
  const saveZone = async (z) => {
    const u = await runIt(() => put(`/admin/zones/${z.id}`, { name: z.name, fee: Number(z.fee), eta_min: Number(z.eta_min), eta_max: Number(z.eta_max), active: !!z.active }), `اتحفظت ${z.name}`);
    if (u) { reloadBoot(); s.reload({ silent: true }); }
  };
  const addZone = async () => {
    const name = window.prompt('اسم المنطقة؟'); if (!name?.trim()) return;
    const fee = window.prompt('رسوم التوصيل (ج.م)؟', '20'); if (fee == null) return;
    if (await runIt(() => post('/admin/zones', { name: name.trim(), fee: Number(fee) }), 'اتضافت المنطقة')) { reloadBoot(); s.reload({ silent: true }); }
  };
  const setZ = (i, k, v) => setZones((zs) => zs.map((z, j) => (j === i ? { ...z, [k]: v } : z)));

  return (
    <>
      <PageHead title="الإعدادات" sub="أي تعديل هنا بيظهر في الموقع على طول">
        <Link to="/admin/logs" className="btn btn--secondary btn--sm"><Icon name="activity" />سجل النشاط</Link>
      </PageHead>
      {(!setup.zonesReviewed || !setup.hoursReviewed) && (
        <Notice tone="warning" icon="alert">
          قبل الإطلاق: {!setup.zonesReviewed && 'راجع رسوم مناطق التوصيل (حاليًا 20 ج.م مبدئيًا)'}{!setup.zonesReviewed && !setup.hoursReviewed && ' · '}{!setup.hoursReviewed && 'حدّد مواعيد العمل'}.
        </Notice>
      )}
      <div className="admin-grid-2">
        <section className="panel stack gap-md">
          <h2 className="h4">بيانات المطعم</h2>
          <div className="form-grid">
            <div className="field"><label htmlFor="r1">اسم المطعم</label><input id="r1" className="input" value={r.name} onChange={(e) => setR({ ...r, name: e.target.value })} /></div>
            <div className="field"><label htmlFor="r2">اسم الفرع</label><input id="r2" className="input" value={r.branchName} onChange={(e) => setR({ ...r, branchName: e.target.value })} /></div>
          </div>
          <div className="field"><label htmlFor="r3">العنوان الكامل</label><input id="r3" className="input" value={r.address} onChange={(e) => setR({ ...r, address: e.target.value })} /></div>
          <div className="field"><label htmlFor="r4">عنوان مختصر</label><input id="r4" className="input" value={r.shortAddress} onChange={(e) => setR({ ...r, shortAddress: e.target.value })} /></div>
          <div className="field"><label htmlFor="r5">البحث على خرائط جوجل</label><input id="r5" className="input" value={r.mapsQuery} onChange={(e) => setR({ ...r, mapsQuery: e.target.value })} /></div>
          <div className="form-grid">
            <div className="field"><label htmlFor="r6">أرقام التليفون (رقم في كل سطر)</label><textarea id="r6" className="textarea" dir="ltr" rows={2} value={r.phonesText} onChange={(e) => setR({ ...r, phonesText: e.target.value })} /></div>
            <div className="field"><label htmlFor="r7">واتساب (بكود الدولة)</label><input id="r7" className="input" dir="ltr" value={r.whatsapp} onChange={(e) => setR({ ...r, whatsapp: e.target.value })} placeholder="2010…" /></div>
          </div>
          <h3 className="label-m">السوشيال ميديا (بتظهر في الفوتر لو اتكتبت)</h3>
          {['facebook', 'instagram', 'tiktok'].map((k) => (
            <div key={k} className="field"><label htmlFor={`so-${k}`} className="ltr">{k}</label><input id={`so-${k}`} className="input" dir="ltr" type="url" placeholder="https://" value={r.social?.[k] || ''} onChange={(e) => setR({ ...r, social: { ...r.social, [k]: e.target.value } })} /></div>
          ))}
          <button type="button" className="btn btn--primary" onClick={saveRestaurant}><Icon name="check" />حفظ بيانات المطعم</button>
        </section>

        <section className="panel stack gap-md">
          <h2 className="h4">الطلب أونلاين</h2>
          <p className="caption">زرار إيقاف/تشغيل استقبال الطلبات موجود فوق في الشريط الجانبي.</p>
          <div className="row between"><span>تقفيل الطلب أوتوماتيك برّه مواعيد العمل</span><Toggle checked={o.useHours} onChange={(v) => setO({ ...o, useHours: v })} label="تفعيل مواعيد العمل" /></div>
          {o.useHours && (
            <div className="form-grid">
              <div className="field"><label htmlFor="h1">بيفتح الساعة</label><input id="h1" className="input" type="time" value={o.open_} onChange={(e) => setO({ ...o, open_: e.target.value })} /></div>
              <div className="field"><label htmlFor="h2">بيقفل الساعة</label><input id="h2" className="input" type="time" value={o.close_} onChange={(e) => setO({ ...o, close_: e.target.value })} /><span className="field-helper">لو بعد نص الليل (مثلًا 02:00) عادي</span></div>
            </div>
          )}
          <div className="field"><label htmlFor="h3">نص المواعيد اللي بيظهر للعميل</label><input id="h3" className="input" value={o.hoursText || ''} onChange={(e) => setO({ ...o, hoursText: e.target.value })} placeholder="يوميًا من 12 الظهر لـ 2 بالليل" /></div>
          <div className="form-grid">
            <div className="field"><label htmlFor="h4">الحد الأدنى للطلب (ج.م)</label><input id="h4" className="input" type="number" min="0" value={o.minOrder} onChange={(e) => setO({ ...o, minOrder: e.target.value })} /></div>
            <div className="field"><label htmlFor="h5">وقت تجهيز الاستلام (دقايق)</label>
              <div className="row gap-xs"><input id="h5" className="input" type="number" min="1" value={o.pickupEta[0]} onChange={(e) => setO({ ...o, pickupEta: [e.target.value, o.pickupEta[1]] })} aria-label="من" /><span>–</span><input className="input" type="number" min="1" value={o.pickupEta[1]} onChange={(e) => setO({ ...o, pickupEta: [o.pickupEta[0], e.target.value] })} aria-label="لحد" /></div>
            </div>
          </div>
          <div className="row between"><span>العميل يقدر يلغي الطلب قبل ما يتأكد</span><Toggle checked={!!o.allowCustomerCancel} onChange={(v) => setO({ ...o, allowCustomerCancel: v })} label="إلغاء العميل" /></div>
          <button type="button" className="btn btn--primary" onClick={saveOrdering}><Icon name="check" />حفظ إعدادات الطلب</button>
        </section>

        <section className="panel stack gap-md">
          <div className="row between"><h2 className="h4">مناطق التوصيل</h2><button type="button" className="btn btn--ghost btn--sm" onClick={addZone}><Icon name="plus" />منطقة</button></div>
          <div className="table-scroll">
            <table className="table">
              <thead><tr><th>المنطقة</th><th>الرسوم</th><th>الوقت (دقيقة)</th><th>مفعّلة</th><th aria-label="حفظ" /></tr></thead>
              <tbody>{zones.map((z, i) => (
                <tr key={z.id}>
                  <td><input className="input input--sm" value={z.name} onChange={(e) => setZ(i, 'name', e.target.value)} aria-label="اسم المنطقة" /></td>
                  <td><input className="input input--sm" type="number" min="0" style={{ width: 80 }} value={z.fee} onChange={(e) => setZ(i, 'fee', e.target.value)} aria-label={`رسوم ${z.name}`} /></td>
                  <td><div className="row gap-xs"><input className="input input--sm" type="number" min="1" style={{ width: 64 }} value={z.eta_min} onChange={(e) => setZ(i, 'eta_min', e.target.value)} aria-label="من" />–<input className="input input--sm" type="number" min="1" style={{ width: 64 }} value={z.eta_max} onChange={(e) => setZ(i, 'eta_max', e.target.value)} aria-label="لحد" /></div></td>
                  <td><Toggle checked={!!z.active} onChange={(v) => setZ(i, 'active', v)} label={`تفعيل ${z.name}`} /></td>
                  <td><button type="button" className="btn btn--secondary btn--sm" onClick={() => saveZone(z)}>حفظ</button></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <p className="caption">العميل اللي منطقته مش في القايمة بيختار «منطقة تانية» وبيتأكد معاه الكاشير على التليفون.</p>
        </section>

        <section className="panel stack gap-md">
          <h2 className="h4">طرق الدفع</h2>
          <div className="row between"><span>كاش عند الاستلام</span><Toggle checked disabled onChange={() => {}} label="كاش" /></div>
          <div className="row between"><span>محفظة إلكترونية / InstaPay <span className="badge badge--muted">غير مربوط</span></span><Toggle checked={false} disabled onChange={() => {}} label="محفظة" /></div>
          <div className="row between"><span>بطاقة بنكية <span className="badge badge--muted">غير مربوط</span></span><Toggle checked={false} disabled onChange={() => {}} label="بطاقة" /></div>
          <p className="caption">الدفع الإلكتروني محتاج حساب تاجر عند بوابة دفع (Paymob / Fawry …) وربطه بالسيرفر — مش متفعّل لسه.</p>
        </section>

        <ChangePassword />
      </div>
    </>
  );
}

/* ---------------- A15 · CMS ---------------- */
const BLOCKS = [
  ['hero', 'الهيرو (أول الصفحة)'], ['categories', 'الأقسام'], ['offer', 'بانر العرض (من أول كوبون مفعّل)'], ['bestSellers', 'الأكثر طلبًا (الأصناف اللي عليها شارة)'],
  ['combos', 'وجبات وعائلي'], ['why', 'ليه مكشكش؟'], ['info', 'معلومات الفرع'],
];
export function CMS() {
  const { reloadBoot } = useStore();
  const runIt = useRun();
  const s = useApi('/admin/settings');
  const [h, setH] = useState(null);
  useEffect(() => { if (s.data) setH({ ...s.data.home, blocks: { ...s.data.home.blocks } }); }, [s.data]);
  const g = guard(s); if (g) return g;
  if (!h) return <Loading />;
  const publish = async () => { if (await runIt(() => put('/admin/settings/home', h), 'اتنشر التعديل على الموقع')) reloadBoot(); };
  return (
    <>
      <PageHead title="محتوى الموقع" sub="فعّل أو اخفي أقسام الصفحة الرئيسية وعدّل نص الهيرو">
        <Link to="/" target="_blank" className="btn btn--secondary btn--sm"><Icon name="eye" />معاينة الموقع</Link>
        <button type="button" className="btn btn--primary" onClick={publish}><Icon name="check" />نشر</button>
      </PageHead>
      <div className="admin-grid-2">
        <section className="panel stack gap-md">
          <h2 className="h4">نص الهيرو</h2>
          <div className="field"><label htmlFor="ht">العنوان (سطر جديد = سطر في التصميم)</label><textarea id="ht" className="textarea" rows={2} maxLength={60} value={h.heroTitle} onChange={(e) => setH({ ...h, heroTitle: e.target.value })} /></div>
          <div className="field"><label htmlFor="hx">النص</label><textarea id="hx" className="textarea" rows={3} maxLength={200} value={h.heroText} onChange={(e) => setH({ ...h, heroText: e.target.value })} /></div>
        </section>
        <section className="stack gap-sm">
          {BLOCKS.map(([k, t]) => (
            <div key={k} className="panel row gap-md cms-row">
              <Icon name="layout" size={20} className="subtle" />
              <div className="grow"><strong>{t}</strong></div>
              <Toggle checked={h.blocks[k] !== false} onChange={(v) => setH({ ...h, blocks: { ...h.blocks, [k]: v } })} label={`إظهار ${t}`} />
            </div>
          ))}
          <p className="caption">قسم آراء العملاء مش موجود عن قصد — مش بنعرض تقييمات غير الحقيقية المنشورة.</p>
        </section>
      </div>
    </>
  );
}

/* ---------------- A16 · Notifications ---------------- */
export function Notifications() {
  const { refreshCounts } = useAdmin();
  const navigate = useNavigate();
  const s = useApi('/admin/notifications');
  useLive('notification', () => s.reload({ silent: true }));
  const g = guard(s); if (g) return g;
  const icon = { order: 'receipt', stock: 'alert', review: 'star', delivered: 'check', cancel: 'x', message: 'message' };
  const readAll = async () => { await post('/admin/notifications/read-all').catch(() => {}); s.reload({ silent: true }); refreshCounts(); };
  const open = async (n) => {
    if (!n.read) { await post(`/admin/notifications/${n.id}/read`).catch(() => {}); refreshCounts(); }
    if (n.link) navigate(n.link); else s.reload({ silent: true });
  };
  return (
    <>
      <PageHead title="الإشعارات" sub={s.data.unread ? `${s.data.unread} مش مقروء` : 'كله مقروء'}>
        {s.data.unread > 0 && <button type="button" className="btn btn--secondary btn--sm" onClick={readAll}><Icon name="check" />علّم الكل كمقروء</button>}
      </PageHead>
      <div className="panel panel--flush">
        {!s.data.items.length && <Empty>مفيش إشعارات لسه.</Empty>}
        {s.data.items.map((n) => (
          <button key={n.id} type="button" className={`notif-row ${!n.read ? 'is-unread' : ''}`} onClick={() => open(n)} style={{ width: '100%', textAlign: 'start' }}>
            <span className={`notif-row__icon notif-row__icon--${n.type}`}><Icon name={icon[n.type] || 'bell'} size={20} /></span>
            <div className="grow"><strong>{n.title}</strong>{n.body && <span className="body-s muted d-block">{n.body}</span>}</div>
            <span className="caption">{ago(n.created_at)}</span>
          </button>
        ))}
      </div>
    </>
  );
}

/* ---------------- A17 · Activity logs ---------------- */
const MODULES = { orders: 'الطلبات', catalog: 'المنيو', inventory: 'المخزون', offers: 'العروض', customers: 'العملاء', reviews: 'التقييمات', delivery: 'التوصيل', staff: 'الموظفين', settings: 'الإعدادات', auth: 'الدخول' };
export function Logs() {
  const [mod, setMod] = useState('');
  const s = useApi(`/admin/logs${mod ? `?module=${mod}` : ''}`);
  const g = guard(s);
  return (
    <>
      <PageHead title="سجل النشاط" sub="كل تعديل بيتسجل باسم الموظف والوقت — مينفعش يتمسح">
        <select className="select select--sm" aria-label="فلترة بالقسم" value={mod} onChange={(e) => setMod(e.target.value)}>
          <option value="">كل الأقسام</option>{Object.entries(MODULES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </PageHead>
      {g || (
        <div className="panel panel--flush">
          <div className="table-scroll">
            <table className="table">
              <thead><tr><th>الوقت</th><th>الموظف</th><th>الإجراء</th><th>القسم</th></tr></thead>
              <tbody>{s.data.map((l) => <tr key={l.id}><td className="caption">{fmtDateTime(l.created_at)}</td><td><strong>{l.user_name || 'العميل'}</strong></td><td>{l.action}</td><td className="caption">{MODULES[l.module] || l.module}</td></tr>)}</tbody>
            </table>
          </div>
          {!s.data.length && <Empty>مفيش نشاط مسجّل.</Empty>}
        </div>
      )}
    </>
  );
}
