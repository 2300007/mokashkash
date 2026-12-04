import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import { DemoTag, Notice, PhaseTag, Status, Toggle } from '../../components/ui.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import {
  DEMO_COUPONS, DEMO_CUSTOMERS, DEMO_DRIVERS, DEMO_LOGS, DEMO_NOTIFICATIONS, DEMO_ORDERS, DEMO_REVIEWS,
  DEMO_STAFF, DEMO_TOP_ITEMS, PERMISSIONS, ROLES,
} from '../../data/demo.js';
import { RESTAURANT, SETTINGS, currency } from '../../data/restaurant.js';
import { PageHead } from './AdminLayout.jsx';

const Stars = ({ n }) => (
  <span className="mini-stars" aria-label={`${n} من 5`}>{[1, 2, 3, 4, 5].map((i) => <Icon key={i} name={i <= n ? 'starFill' : 'star'} size={14} />)}</span>
);

/* ---------------- A8 · Offers & coupons ---------------- */
export function OffersAdmin() {
  const [coupons, setCoupons] = useState(DEMO_COUPONS);
  return (
    <>
      <PageHead title="العروض والكوبونات"><DemoTag /><button type="button" className="btn btn--primary"><Icon name="plus" />كوبون جديد</button></PageHead>
      <div className="panel panel--flush">
        <table className="table">
          <thead><tr><th>الكود</th><th>النوع</th><th>الحد الأدنى</th><th>الاستخدام</th><th>ينتهي</th><th>مفعّل</th></tr></thead>
          <tbody>
            {coupons.map((c) => (
              <tr key={c.code}>
                <td><strong className="latin-display ltr">{c.code}</strong><span className="caption d-block">{c.desc}</span></td>
                <td>{c.type === 'percent' ? `${c.value}%` : c.type === 'fixed' ? currency(c.value) : 'صنف هدية'}</td>
                <td>{currency(c.min)}</td>
                <td style={{ minWidth: 140 }}><div className="meter"><span style={{ width: `${(c.uses / c.limit) * 100}%` }} /></div><span className="caption">{c.uses} / {c.limit}</span></td>
                <td>{c.ends}</td>
                <td><Toggle checked={c.active} onChange={(v) => setCoupons(coupons.map((x) => (x.code === c.code ? { ...x, active: v } : x)))} label={`تفعيل ${c.code}`} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/* ---------------- A9 · Customers & loyalty ---------------- */
export function Customers() {
  return (
    <>
      <PageHead title="العملاء والولاء" sub="أرقام الموبايل متخبية جزئيًا لحماية الخصوصية"><DemoTag /></PageHead>
      <div className="kpi-grid kpi-grid--3">
        <div className="kpi-card"><span className="body-s muted">عملاء الشهر</span><strong className="kpi">412</strong></div>
        <div className="kpi-card"><span className="body-s muted">عملاء متكررين</span><strong className="kpi">38%</strong></div>
        <div className="kpi-card"><div className="row between"><span className="body-s muted">برنامج الولاء</span><PhaseTag /></div><strong className="kpi">—</strong></div>
      </div>
      <div className="panel panel--flush">
        <table className="table">
          <thead><tr><th>العميل</th><th>الموبايل</th><th>الطلبات</th><th>إجمالي الإنفاق</th><th>آخر طلب</th><th>التصنيف</th></tr></thead>
          <tbody>
            {DEMO_CUSTOMERS.map((c) => (
              <tr key={c.name}><td><strong>{c.name}</strong></td><td className="ltr caption">{c.phone}</td><td>{c.orders}</td><td>{currency(c.spent)}</td><td>{c.last}</td><td><span className="badge badge--muted">{c.tag}</span></td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/* ---------------- A10 · Reviews moderation ---------------- */
export function Reviews() {
  const { showToast } = useStore();
  const [items, setItems] = useState(DEMO_REVIEWS);
  const setStatus = (id, status) => { setItems(items.map((r) => (r.id === id ? { ...r, status } : r))); showToast(status === 'published' ? 'اتنشر التقييم' : 'اتخفى التقييم'); };
  const label = { pending: ['محتاج مراجعة', 'badge--warning'], published: ['منشور', 'badge--discount'], hidden: ['مخفي', 'badge--muted'] };
  return (
    <>
      <PageHead title="التقييمات" sub="كل تقييم مرتبط بطلب حقيقي (موثّق) — مفيش تقييمات مزيفة"><DemoTag>تقييمات تجريبية للعرض</DemoTag></PageHead>
      <Notice tone="info" icon="info">قسم التقييمات في الموقع العام مخفي لحد ما يوصل تقييمات حقيقية من عملاء.</Notice>
      <div className="stack gap-md" style={{ marginTop: 16 }}>
        {items.map((r) => (
          <article key={r.id} className="panel stack gap-sm">
            <div className="row between wrap gap-sm">
              <strong>{r.customer} · طلب <span className="ltr">#{r.order}</span></strong>
              <span className={`badge ${label[r.status][1]}`}>{label[r.status][0]}</span>
            </div>
            <div className="row gap-xl wrap body-s">
              <span className="row gap-xs">المطعم <Stars n={r.restaurant} /></span>
              <span className="row gap-xs">التوصيل <Stars n={r.delivery} /></span>
              {r.products.map(([n, s]) => <span key={n} className="row gap-xs">{n} <Stars n={s} /></span>)}
            </div>
            <p>“{r.text}”</p>
            <div className="row between wrap gap-sm">
              <span className="caption">{r.date}</span>
              <div className="row gap-sm">
                <button type="button" className="btn btn--secondary btn--sm"><Icon name="message" />رد</button>
                {r.status !== 'hidden' && <button type="button" className="btn btn--secondary btn--sm" onClick={() => setStatus(r.id, 'hidden')}><Icon name="eyeOff" />إخفاء</button>}
                {r.status !== 'published' && <button type="button" className="btn btn--primary btn--sm" onClick={() => setStatus(r.id, 'published')}><Icon name="check" />نشر</button>}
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
  const out = DEMO_ORDERS.filter((o) => ['ready', 'out'].includes(o.status) && o.type === 'delivery');
  const st = { out: ['في مشوار', 'badge--featured'], available: ['متاح', 'badge--discount'], off: ['خارج الشيفت', 'badge--muted'] };
  return (
    <>
      <PageHead title="التوصيل والمناديب"><DemoTag /><button type="button" className="btn btn--primary"><Icon name="plus" />مندوب جديد</button></PageHead>
      <div className="admin-grid-2">
        <section className="panel stack gap-md">
          <h2 className="h4">المناديب</h2>
          {DEMO_DRIVERS.map((d) => (
            <div key={d.name} className="row gap-md driver-row">
              <span className="avatar avatar--sm">{d.name[0]}</span>
              <div className="grow"><strong>{d.name}</strong><span className="caption d-block ltr">{d.phone}</span></div>
              <span className="caption">{d.today} مشوار النهارده</span>
              <span className={`badge ${st[d.status][1]}`}>{st[d.status][0]}</span>
            </div>
          ))}
        </section>
        <section className="panel stack gap-md">
          <h2 className="h4">طلبات محتاجة توصيل</h2>
          {out.map((o) => (
            <div key={o.id} className="row gap-md driver-row">
              <strong className="ltr">#{o.id}</strong><span className="grow body-s">{o.customer} · {o.area}</span><Status status={o.status} />
              <select className="select select--sm" aria-label="عيّن مندوب" defaultValue={o.status === 'out' ? DEMO_DRIVERS[0].name : ''}><option value="">عيّن مندوب</option>{DEMO_DRIVERS.filter((d) => d.status !== 'off').map((d) => <option key={d.name}>{d.name}</option>)}</select>
            </div>
          ))}
          <div className="map-placeholder"><span className="icon-btn"><Icon name="map" /></span><strong>خريطة المناديب لايف</strong><PhaseTag /></div>
        </section>
      </div>
      <section className="panel stack gap-md">
        <h2 className="h4">مناطق التوصيل</h2>
        <table className="table"><thead><tr><th>المنطقة</th><th>رسوم التوصيل</th><th>الوقت المتوقع</th></tr></thead>
          <tbody>{SETTINGS.deliveryZones.map((z) => <tr key={z}><td>{z}</td><td className="caption">يحددها صاحب المطعم</td><td className="caption">يحددها صاحب المطعم</td></tr>)}</tbody>
        </table>
      </section>
    </>
  );
}

/* ---------------- A12 · Reports ---------------- */
export function Reports() {
  const days = [['السبت', 14200], ['الأحد', 11800], ['الاتنين', 12650], ['التلات', 13900], ['الأربع', 15100], ['الخميس', 19800], ['الجمعة', 21400]];
  const max = Math.max(...days.map(([, v]) => v));
  return (
    <>
      <PageHead title="التقارير" sub="آخر 7 أيام">
        <DemoTag>أرقام تجريبية</DemoTag>
        <button type="button" className="btn btn--secondary btn--sm"><Icon name="calendar" />آخر 7 أيام</button>
        <button type="button" className="btn btn--dark btn--sm"><Icon name="upload" />تصدير Excel</button>
      </PageHead>
      <div className="kpi-grid">
        {[['إجمالي المبيعات', '108,850 ج.م'], ['عدد الطلبات', '436'], ['متوسط الطلب', '250 ج.م'], ['نسبة الإلغاء', '2.1%']].map(([t, v]) => (
          <div key={t} className="kpi-card"><span className="body-s muted">{t}</span><strong className="kpi">{v}</strong></div>
        ))}
      </div>
      <div className="admin-grid-2">
        <section className="panel">
          <div className="panel__head"><h2 className="h4">المبيعات اليومية</h2><span className="caption">ج.م</span></div>
          <div className="bars bars--wide" role="img" aria-label="المبيعات اليومية">
            {days.map(([d, v]) => (
              <div key={d} className="bars__col" title={`${d}: ${currency(v)}`}>
                <span className="bars__val">{(v / 1000).toFixed(1)}k</span>
                <span className="bars__bar" style={{ height: `${(v / max) * 100}%` }} />
                <span className="bars__label">{d}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="panel stack gap-md">
          <div className="panel__head"><h2 className="h4">توصيل مقابل استلام</h2></div>
          <div className="split-bar"><span style={{ width: '72%' }}>توصيل 72%</span><span style={{ width: '28%' }}>استلام 28%</span></div>
          <h3 className="h4" style={{ marginTop: 12 }}>الأصناف الأكثر مبيعًا</h3>
          <ol className="rank-list">
            {DEMO_TOP_ITEMS.map(([n, q, r], i) => <li key={n}><span className="rank-list__n">{i + 1}</span><span className="grow">{n}</span><span className="caption">{q} طلب</span><strong>{currency(r)}</strong></li>)}
          </ol>
        </section>
      </div>
    </>
  );
}

/* ---------------- A13 · Staff & permissions ---------------- */
export function Staff() {
  return (
    <>
      <PageHead title="الموظفين والصلاحيات">
        <Link to="/admin/logs" className="btn btn--secondary btn--sm"><Icon name="activity" />سجل النشاط</Link>
        <button type="button" className="btn btn--primary"><Icon name="plus" />موظف جديد</button>
      </PageHead>
      <div className="panel panel--flush">
        <table className="table">
          <thead><tr><th>الموظف</th><th>الدور</th><th>الإيميل</th><th>آخر نشاط</th><th>مفعّل</th></tr></thead>
          <tbody>{DEMO_STAFF.map((s) => <tr key={s.name}><td><div className="row gap-sm"><span className="avatar avatar--sm">{s.name[0]}</span><strong>{s.name}</strong></div></td><td><span className="badge badge--muted">{s.role}</span></td><td className="caption ltr">{s.email}</td><td className="caption">{s.last}</td><td><Toggle checked={s.active} onChange={() => {}} label={`تفعيل ${s.name}`} /></td></tr>)}</tbody>
        </table>
      </div>
      <section className="panel stack gap-md">
        <h2 className="h4">مصفوفة الصلاحيات</h2>
        <div className="table-scroll">
          <table className="table table--matrix">
            <thead><tr><th>الصلاحية</th>{ROLES.map((r) => <th key={r}>{r}</th>)}</tr></thead>
            <tbody>{PERMISSIONS.map(([p, row]) => <tr key={p}><td>{p}</td>{row.map((v, i) => <td key={i}>{v ? <Icon name="check" size={18} className="success" /> : <span className="subtle">—</span>}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </section>
    </>
  );
}

/* ---------------- A14 · Settings ---------------- */
export function Settings() {
  const { orderingOpen, setOrderingOpen } = useStore();
  return (
    <>
      <PageHead title="الإعدادات" sub="الحقول الفاضية لازم صاحب المطعم يكملها قبل الإطلاق">
        <Link to="/admin/logs" className="btn btn--secondary btn--sm"><Icon name="activity" />سجل النشاط</Link>
        <button type="button" className="btn btn--primary"><Icon name="check" />حفظ</button>
      </PageHead>
      <div className="admin-grid-2">
        <section className="panel stack gap-md">
          <h2 className="h4">بيانات المطعم</h2>
          <div className="field"><label htmlFor="s1">اسم المطعم</label><input id="s1" className="input" defaultValue={RESTAURANT.name} /></div>
          <div className="field"><label htmlFor="s2">العنوان</label><input id="s2" className="input" defaultValue={RESTAURANT.branch.address} /></div>
          <div className="form-grid">
            <div className="field"><label htmlFor="s3">تليفون 1</label><input id="s3" className="input" dir="ltr" defaultValue={RESTAURANT.phones[0]} /></div>
            <div className="field"><label htmlFor="s4">تليفون 2</label><input id="s4" className="input" dir="ltr" defaultValue={RESTAURANT.phones[1]} /></div>
          </div>
        </section>
        <section className="panel stack gap-md">
          <h2 className="h4">الطلب أونلاين</h2>
          <div className="row between"><span>استقبال الطلبات</span><Toggle checked={orderingOpen} onChange={setOrderingOpen} label="استقبال الطلبات" /></div>
          <div className="field"><label htmlFor="s5">مواعيد العمل</label><input id="s5" className="input" placeholder="مثلًا: يوميًا من 12 الظهر لـ 2 بالليل" /><span className="field-helper">لسه ما اتحددتش — بتظهر في الموقع "هتتحدد قريبًا"</span></div>
          <div className="field"><label htmlFor="s6">رسوم التوصيل الافتراضية</label><input id="s6" className="input" placeholder="يحددها صاحب المطعم" /><span className="field-helper">الموقع بيستخدم 20 ج.م كرقم تجريبي لحد ما تتحدد</span></div>
          <div className="field"><label htmlFor="s7">الحد الأدنى للطلب</label><input id="s7" className="input" placeholder="اختياري" /></div>
        </section>
        <section className="panel stack gap-md">
          <h2 className="h4">طرق الدفع</h2>
          {Object.entries(SETTINGS.payments).map(([k, p]) => (
            <div key={k} className="row between"><span>{p.label}{p.note && <span className="badge badge--muted" style={{ marginInlineStart: 8 }}>{p.enabled ? '' : 'غير مربوط'}</span>}</span><Toggle checked={p.enabled} onChange={() => {}} label={p.label} /></div>
          ))}
          <p className="caption">الدفع الإلكتروني محتاج حساب عند بوابة دفع (Paymob / Fawry …) وربط بالباك إند.</p>
        </section>
        <section className="panel stack gap-md">
          <h2 className="h4">الإشعارات</h2>
          {['SMS للعميل مع كل حالة', 'واتساب للعميل', 'صوت عند الطلب الجديد', 'إيميل تقرير يومي'].map((n, i) => (
            <div key={n} className="row between"><span>{n}</span><Toggle checked={i === 2} onChange={() => {}} label={n} /></div>
          ))}
          <p className="caption">SMS وواتساب محتاجين ربط بمزوّد خدمة.</p>
        </section>
      </div>
    </>
  );
}

/* ---------------- A15 · CMS ---------------- */
export function CMS() {
  const blocks = [
    ['الهيرو (الصفحة الرئيسية)', 'جعان؟ مكشكش عندك!', true],
    ['بانر العرض', 'خصم 10% على طلبك فوق 200 ج.م', true],
    ['الأكثر طلبًا', 'يتحدد تلقائيًا من الشارات', true],
    ['وجبات وعائلي', '4 أصناف', true],
    ['ليه مكشكش؟', '3 مميزات', true],
    ['آراء العملاء', 'مخفي لحد ما يوصل تقييمات حقيقية', false],
  ];
  return (
    <>
      <PageHead title="محتوى الموقع" sub="رتّب وفعّل أقسام الصفحة الرئيسية"><Link to="/" className="btn btn--secondary btn--sm"><Icon name="eye" />معاينة الموقع</Link><button type="button" className="btn btn--primary"><Icon name="check" />نشر</button></PageHead>
      <div className="stack gap-sm">
        {blocks.map(([t, d, on]) => (
          <div key={t} className="panel row gap-md cms-row">
            <Icon name="menu" size={20} className="subtle" />
            <div className="grow"><strong>{t}</strong><span className="caption d-block">{d}</span></div>
            <button type="button" className="icon-btn" aria-label={`تعديل ${t}`}><Icon name="pencil" size={18} /></button>
            <Toggle checked={on} onChange={() => {}} label={`إظهار ${t}`} />
          </div>
        ))}
      </div>
    </>
  );
}

/* ---------------- A16 · Notifications ---------------- */
export function Notifications() {
  const icon = { order: 'receipt', stock: 'alert', review: 'star', delivered: 'check', cancel: 'x' };
  return (
    <>
      <PageHead title="الإشعارات"><DemoTag /><button type="button" className="btn btn--secondary btn--sm"><Icon name="check" />علّم الكل كمقروء</button></PageHead>
      <div className="panel panel--flush">
        {DEMO_NOTIFICATIONS.map((n) => (
          <div key={n.title} className={`notif-row ${n.unread ? 'is-unread' : ''}`}>
            <span className={`notif-row__icon notif-row__icon--${n.type}`}><Icon name={icon[n.type]} size={20} /></span>
            <div className="grow"><strong>{n.title}</strong><span className="body-s muted d-block">{n.body}</span></div>
            <span className="caption">{n.time}</span>
          </div>
        ))}
      </div>
    </>
  );
}

/* ---------------- A17 · Activity logs ---------------- */
export function Logs() {
  return (
    <>
      <PageHead title="سجل النشاط" sub="كل تعديل بيتسجل باسم الموظف والوقت — مينفعش يتمسح"><DemoTag /><button type="button" className="btn btn--secondary btn--sm"><Icon name="filter" />فلترة</button></PageHead>
      <div className="panel panel--flush">
        <table className="table">
          <thead><tr><th>الوقت</th><th>الموظف</th><th>الدور</th><th>الإجراء</th><th>القسم</th></tr></thead>
          <tbody>{DEMO_LOGS.map(([t, who, role, act, mod]) => <tr key={t + act}><td className="caption">{t}</td><td><strong>{who}</strong></td><td><span className="badge badge--muted">{role}</span></td><td>{act}</td><td className="caption">{mod}</td></tr>)}</tbody>
        </table>
      </div>
    </>
  );
}
