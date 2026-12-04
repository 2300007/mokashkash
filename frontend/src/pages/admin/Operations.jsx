import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import { DemoTag, Notice, OrderNo, Status } from '../../components/ui.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { DEMO_INVENTORY, DEMO_KPIS, DEMO_ORDERS, DEMO_SALES_BY_HOUR, DEMO_TOP_ITEMS, ORDER_STATUSES } from '../../data/demo.js';
import { currency } from '../../data/restaurant.js';
import { PageHead } from './AdminLayout.jsx';

/* ---------------- A1 · Dashboard ---------------- */
export function Dashboard() {
  const max = Math.max(...DEMO_SALES_BY_HOUR.map(([, v]) => v));
  const live = DEMO_ORDERS.filter((o) => ['pending', 'preparing', 'ready', 'out'].includes(o.status));
  const low = DEMO_INVENTORY.filter((i) => i.status !== 'ok');
  return (
    <>
      <PageHead title="نظرة عامة" sub="النهارده · فرع ريست مول">
        <DemoTag>كل الأرقام تجريبية</DemoTag>
        <Link to="/admin/reports" className="btn btn--secondary btn--sm"><Icon name="trending" />التقارير</Link>
      </PageHead>

      <div className="kpi-grid">
        {DEMO_KPIS.map((k) => (
          <div key={k.title} className="kpi-card">
            <div className="row between"><span className="body-s muted">{k.title}</span><span className="kpi-card__icon"><Icon name={k.icon} size={20} /></span></div>
            <strong className="kpi">{k.value}</strong>
            <span className={`label-s ${k.up ? 'success' : 'danger'}`}>{k.delta} عن امبارح</span>
          </div>
        ))}
      </div>

      <div className="admin-grid-2">
        <section className="panel">
          <div className="panel__head"><h2 className="h4">الطلبات حسب الساعة</h2><span className="caption">عدد الطلبات</span></div>
          <div className="bars" role="img" aria-label="رسم بياني لعدد الطلبات حسب الساعة">
            {DEMO_SALES_BY_HOUR.map(([h, v]) => (
              <div key={h} className="bars__col" title={`${h}: ${v} طلب`}>
                <span className="bars__val">{v}</span>
                <span className="bars__bar" style={{ height: `${(v / max) * 100}%` }} />
                <span className="bars__label">{h}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="panel">
          <div className="panel__head"><h2 className="h4">الأكثر مبيعًا</h2><span className="caption">النهارده</span></div>
          <ol className="rank-list">
            {DEMO_TOP_ITEMS.map(([name, qty, rev], i) => (
              <li key={name}>
                <span className="rank-list__n">{i + 1}</span>
                <span className="grow"><strong>{name}</strong><span className="caption d-block">{qty} طلب</span></span>
                <span className="label-m">{currency(rev)}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <div className="admin-grid-2">
        <section className="panel">
          <div className="panel__head"><h2 className="h4">طلبات شغالة دلوقتي</h2><Link to="/admin/orders" className="link-more">كل الطلبات<Icon name="chevronLeft" size={16} /></Link></div>
          <table className="table">
            <thead><tr><th>الطلب</th><th>العميل</th><th>الإجمالي</th><th>الحالة</th><th>الوقت</th></tr></thead>
            <tbody>
              {live.map((o) => (
                <tr key={o.id}>
                  <td className="ltr label-m">#{o.id}</td><td>{o.customer}</td><td>{currency(o.total)}</td><td><Status status={o.status} /></td>
                  <td className={o.late ? 'danger label-s' : 'caption'}>{o.late ? `متأخر · ${o.ago} د` : `منذ ${o.ago} د`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="panel">
          <div className="panel__head"><h2 className="h4">تنبيهات المخزون</h2><Link to="/admin/inventory" className="link-more">المخزون<Icon name="chevronLeft" size={16} /></Link></div>
          <ul className="stack gap-sm">
            {low.map((i) => (
              <li key={i.item} className={`alert-row ${i.status === 'out' ? 'is-out' : ''}`}>
                <Icon name="alert" size={18} />
                <span className="grow"><strong>{i.item}</strong> — {i.status === 'out' ? 'خلص' : `فاضل ${i.qty} ${i.unit}`}</span>
                <span className="caption">الحد الأدنى {i.min}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}

/* ---------------- A2 · Orders ---------------- */
const FLOW = ['pending', 'confirmed', 'preparing', 'ready', 'out', 'delivered'];
export function Orders() {
  const { showToast } = useStore();
  const [orders, setOrders] = useState(DEMO_ORDERS);
  const [filter, setFilter] = useState('all');
  const [selId, setSelId] = useState('MK-2046');
  const counts = useMemo(() => Object.fromEntries(Object.keys(ORDER_STATUSES).map((s) => [s, orders.filter((o) => o.status === s).length])), [orders]);
  const list = filter === 'all' ? orders : orders.filter((o) => o.status === filter);
  const sel = orders.find((o) => o.id === selId) || list[0];
  const advance = (o) => {
    const next = FLOW[FLOW.indexOf(o.status) + 1];
    if (!next) return;
    setOrders((prev) => prev.map((x) => (x.id === o.id ? { ...x, status: next } : x)));
    showToast(`#${o.id} → ${ORDER_STATUSES[next].label}`);
  };
  const cancel = (o) => { setOrders((prev) => prev.map((x) => (x.id === o.id ? { ...x, status: 'cancelled' } : x))); showToast(`اتلغى الطلب #${o.id}`); };
  const nextLabel = { pending: 'أكّد الطلب وابعته للمطبخ', confirmed: 'ابدأ التحضير', preparing: 'جاهز', ready: 'خرج للتوصيل', out: 'تم التوصيل' };

  return (
    <>
      <PageHead title="الطلبات" sub="تحديث تلقائي كل 15 ثانية (مع الباك إند)">
        <DemoTag />
        <button type="button" className="btn btn--secondary btn--sm"><Icon name="bell" />صوت الطلب الجديد</button>
      </PageHead>
      <div className="chips" style={{ marginBottom: 16 }}>
        <button type="button" className={`chip ${filter === 'all' ? 'is-active' : ''}`} onClick={() => setFilter('all')}>الكل <span className="chip-count">{orders.length}</span></button>
        {Object.entries(ORDER_STATUSES).map(([k, s]) => (
          <button key={k} type="button" className={`chip ${filter === k ? 'is-active' : ''}`} onClick={() => setFilter(k)}>{s.label} <span className="chip-count">{counts[k]}</span></button>
        ))}
      </div>
      <div className="orders-layout">
        <ul className="order-list">
          {list.map((o) => (
            <li key={o.id}>
              <button type="button" className={`order-item ${sel?.id === o.id ? 'is-active' : ''} ${o.late ? 'is-late' : ''}`} onClick={() => setSelId(o.id)}>
                <div className="row between"><strong className="ltr">#{o.id}</strong><Status status={o.status} /></div>
                <div className="row between body-s"><span>{o.customer}</span><span className="muted">{o.type === 'delivery' ? 'توصيل' : 'استلام'} · {currency(o.total)}</span></div>
                <span className={`caption row gap-xs ${o.late ? 'danger' : ''}`}><Icon name={o.late ? 'alert' : 'clock'} size={14} />{o.late ? `متأخر · منذ ${o.ago} د` : o.ago ? `منذ ${o.ago} د` : 'الآن'}</span>
              </button>
            </li>
          ))}
          {!list.length && <li className="caption" style={{ padding: 24, textAlign: 'center' }}>مفيش طلبات في الحالة دي</li>}
        </ul>

        {sel && (
          <section className="panel order-detail">
            <div className="row between wrap gap-md">
              <div>
                <h2 className="h2 row gap-sm"><OrderNo id={sel.id} /><Status status={sel.status} /></h2>
                <span className="caption">{sel.type === 'delivery' ? 'توصيل' : 'استلام من الفرع'}: {sel.time} · منذ {sel.ago} دقايق</span>
              </div>
              <div className="row gap-sm">
                <a href="tel:" className="btn btn--secondary btn--sm"><Icon name="phone" />اتصل بالعميل</a>
                <button type="button" className="btn btn--secondary btn--sm" onClick={() => window.print()}><Icon name="printer" />طباعة</button>
              </div>
            </div>
            <ol className="flow-steps">
              {FLOW.map((s) => (
                <li key={s} className={FLOW.indexOf(s) <= FLOW.indexOf(sel.status) ? 'is-done' : ''}>{ORDER_STATUSES[s].label}</li>
              ))}
            </ol>
            <div className="admin-grid-2 admin-grid-2--flat">
              <div className="stack gap-sm">
                <h3 className="h4">العميل والتوصيل</h3>
                <dl className="kv">
                  <div><dt>الاسم</dt><dd>{sel.customer}</dd></div>
                  <div><dt>الموبايل</dt><dd className="ltr">{sel.phone}</dd></div>
                  <div><dt>المنطقة</dt><dd>{sel.area}</dd></div>
                  <div><dt>الدفع</dt><dd>{sel.pay} عند الاستلام</dd></div>
                </dl>
              </div>
              <div className="stack gap-sm">
                <h3 className="h4">الأصناف</h3>
                <ul className="stack gap-xs">
                  {sel.items.map(([n, q, extra]) => (
                    <li key={n} className="body-s"><strong className="brand">{q}×</strong> {n}{extra && <span className="caption d-block">{extra}</span>}</li>
                  ))}
                </ul>
                {sel.note && <div className="notice notice--accent"><Icon name="message" />{sel.note}</div>}
                <div className="row between label-l"><span>الإجمالي</span><span>{currency(sel.total)}</span></div>
              </div>
            </div>
            <div className="field"><label htmlFor="int-note">ملاحظة داخلية (للموظفين بس)</label><input id="int-note" className="input" placeholder="اكتب ملاحظة…" /></div>
            {!['delivered', 'cancelled'].includes(sel.status) ? (
              <div className="row gap-md">
                <button type="button" className="btn btn--danger-outline" onClick={() => cancel(sel)}>إلغاء الطلب</button>
                <button type="button" className="btn btn--primary btn--lg grow" onClick={() => advance(sel)}><Icon name="check" />{nextLabel[sel.status]}</button>
              </div>
            ) : <Notice tone={sel.status === 'delivered' ? 'success' : 'info'} icon="info">الطلب ده {ORDER_STATUSES[sel.status].label}.</Notice>}
            <p className="caption">الانتقالات المسموحة بس هي اللي بتظهر (جديد ← مؤكد ← بيتحضر …). الإلغاء بيطلب سبب وتأكيد.</p>
          </section>
        )}
      </div>
    </>
  );
}

/* ---------------- A3 · Kitchen display ---------------- */
export function Kitchen() {
  const [orders, setOrders] = useState(DEMO_ORDERS.filter((o) => ['pending', 'preparing', 'ready'].includes(o.status)));
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t); }, []);
  const move = (id, to) => setOrders((p) => (to ? p.map((o) => (o.id === id ? { ...o, status: to } : o)) : p.filter((o) => o.id !== id)));
  const cols = [
    { key: 'pending', title: 'جديد', tone: 'red', btn: ['ابدأ التحضير', 'preparing', 'primary'] },
    { key: 'preparing', title: 'بيتحضر', tone: 'yellow', btn: ['جاهز', 'ready', 'dark'] },
    { key: 'ready', title: 'جاهز', tone: 'green', btn: ['تم التسليم', null, 'secondary'] },
  ];
  return (
    <div className="kds">
      <div className="kds__top">
        <h1 className="row gap-sm h2"><Icon name="chef" style={{ color: 'var(--yellow-400)' }} />شاشة المطبخ</h1>
        <span className="kds__chip"><Icon name="clock" size={16} />متوسط التحضير 11 د</span>
        <DemoTag />
        <strong className="kds__clock latin-display">{now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</strong>
      </div>
      <div className="kds__cols">
        {cols.map((c) => {
          const items = orders.filter((o) => o.status === c.key);
          return (
            <section key={c.key} className="kds__col">
              <h2 className="kds__col-head"><span>{c.title}</span><span className={`kds__count kds__count--${c.tone}`}>{items.length}</span></h2>
              {items.map((o) => (
                <article key={o.id} className={`kds-card ${o.late ? 'is-late' : ''}`}>
                  <div className="row between">
                    <strong className="latin-display kds-card__no ltr">#{o.id}</strong>
                    <span className={`kds-card__time ${o.late ? 'is-late' : ''}`}><Icon name={o.late ? 'alert' : 'clock'} size={14} />{o.ago} د</span>
                  </div>
                  <span className="caption">{o.type === 'delivery' ? 'توصيل' : 'استلام من الفرع'}</span>
                  <ul className="kds-card__items">
                    {o.items.map(([n, q, extra]) => <li key={n}><b>{q}×</b> {n}{extra && <small>{extra}</small>}</li>)}
                  </ul>
                  {o.note && <div className="kds-card__note">{o.note}</div>}
                  <button type="button" className={`btn btn--${c.btn[2]} btn--lg btn--block`} onClick={() => move(o.id, c.btn[1])}>{c.btn[0]}</button>
                </article>
              ))}
              {!items.length && <p className="kds__empty">مفيش طلبات</p>}
            </section>
          );
        })}
      </div>
      <Link to="/admin" className="kds__exit"><Icon name="arrowRight" size={16} />رجوع للوحة التحكم</Link>
    </div>
  );
}
