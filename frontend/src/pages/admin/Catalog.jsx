import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import { Badge, DemoTag, Notice, Toggle } from '../../components/ui.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { DEMO_INVENTORY } from '../../data/demo.js';
import { CATEGORIES, PRODUCTS, basePrice, getProduct } from '../../data/menu.js';
import { currency } from '../../data/restaurant.js';
import { PageHead } from './AdminLayout.jsx';

/* ---------------- A4 · Products ---------------- */
export function Products() {
  const { showToast } = useStore();
  const [items, setItems] = useState(PRODUCTS.filter((p) => !['extras', 'sauces', 'drinks'].includes(p.cat)).map((p) => ({ ...p, available: !p.soldOut })));
  const [cat, setCat] = useState('all');
  const [q, setQ] = useState('');
  const list = items.filter((p) => (cat === 'all' ? true : cat === 'off' ? !p.available : p.cat === cat) && p.name.includes(q.trim()));
  const toggle = (id) => setItems((prev) => prev.map((p) => (p.id === id ? { ...p, available: !p.available } : p)));
  return (
    <>
      <PageHead title="المنتجات" sub={`${items.length} صنف · الأسعار من المنيو الحقيقي`}>
        <Link to="/admin/products/new" className="btn btn--primary"><Icon name="plus" />إضافة منتج</Link>
      </PageHead>
      <div className="toolbar">
        <label className="admin-search admin-search--light"><Icon name="search" size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="دوّر باسم المنتج" /></label>
        <div className="chips">
          <button type="button" className={`chip ${cat === 'all' ? 'is-active' : ''}`} onClick={() => setCat('all')}>الكل</button>
          {CATEGORIES.slice(0, 9).map((c) => <button key={c.id} type="button" className={`chip ${cat === c.id ? 'is-active' : ''}`} onClick={() => setCat(c.id)}>{c.name}</button>)}
          <button type="button" className={`chip ${cat === 'off' ? 'is-active' : ''}`} onClick={() => setCat('off')}><Icon name="alert" size={16} />خلص من المخزون</button>
        </div>
      </div>
      <div className="panel panel--flush">
        <table className="table table--products">
          <thead><tr><th>المنتج</th><th>القسم</th><th>السعر</th><th>المقاسات</th><th>متاح</th><th aria-label="إجراءات" /></tr></thead>
          <tbody>
            {list.map((p) => (
              <tr key={p.id} className={!p.available ? 'is-muted' : ''}>
                <td><div className="row gap-md"><img src={p.image} alt="" width="48" height="48" className="thumb" /><div><strong>{p.name}</strong>{p.badge && <div><Badge type={p.badge} /></div>}</div></div></td>
                <td>{CATEGORIES.find((c) => c.id === p.cat)?.name}</td>
                <td className="label-m">{currency(basePrice(p))}</td>
                <td className="caption">{p.sizes.map((s) => `${s.label} ${s.price}`).join(' · ')}</td>
                <td><Toggle checked={p.available} onChange={() => { toggle(p.id); showToast(`${p.name}: ${p.available ? 'غير متاح' : 'متاح'}`); }} label={`إتاحة ${p.name}`} /></td>
                <td><Link to={`/admin/products/${p.id}`} className="icon-btn" aria-label={`تعديل ${p.name}`}><Icon name="pencil" size={18} /></Link></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!list.length && <p className="caption" style={{ padding: 32, textAlign: 'center' }}>مفيش منتجات مطابقة</p>}
      </div>
    </>
  );
}

/* ---------------- A5 · Add / edit product ---------------- */
export function ProductForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useStore();
  const p = id && id !== 'new' ? getProduct(id) : null;
  const [sizes, setSizes] = useState(p ? p.sizes : [{ id: 'S', label: 'سنجل', price: '' }]);
  const [available, setAvailable] = useState(p ? !p.soldOut : true);
  const save = (e) => { e.preventDefault(); showToast('اتحفظ (تجريبي — محتاج API)'); navigate('/admin/products'); };
  return (
    <form onSubmit={save}>
      <PageHead title={p ? `تعديل: ${p.name}` : 'إضافة منتج'} sub="الحقول المطلوبة عليها *">
        <Link to="/admin/products" className="btn btn--secondary">إلغاء</Link>
        <button type="submit" className="btn btn--primary"><Icon name="check" />حفظ</button>
      </PageHead>
      <div className="admin-grid-form">
        <div className="stack gap-lg">
          <section className="panel stack gap-md">
            <h2 className="h4">البيانات الأساسية</h2>
            <div className="field"><label htmlFor="pn">اسم المنتج *</label><input id="pn" className="input" defaultValue={p?.name} required /></div>
            <div className="field"><label htmlFor="pe">الاسم بالإنجليزي</label><input id="pe" className="input" dir="ltr" placeholder="Big Mokashkash" /></div>
            <div className="field"><label htmlFor="pd">الوصف</label><textarea id="pd" className="textarea" defaultValue={p?.desc} /></div>
            <div className="field"><label htmlFor="pc">القسم *</label>
              <select id="pc" className="select" defaultValue={p?.cat || 'round'}>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
            </div>
          </section>
          <section className="panel stack gap-md">
            <div className="row between"><h2 className="h4">المقاسات والأسعار *</h2><button type="button" className="btn btn--ghost btn--sm" onClick={() => setSizes([...sizes, { id: `X${sizes.length}`, label: '', price: '' }])}><Icon name="plus" />مقاس</button></div>
            {sizes.map((s, i) => (
              <div key={s.id} className="row gap-sm">
                <input className="input" aria-label="اسم المقاس" defaultValue={s.label} placeholder="سنجل / دبل / M / L" />
                <input className="input" aria-label="السعر" defaultValue={s.price} type="number" min="0" placeholder="السعر" style={{ maxWidth: 140 }} />
                <button type="button" className="icon-btn" aria-label="احذف المقاس" disabled={sizes.length === 1} onClick={() => setSizes(sizes.filter((_, j) => j !== i))}><Icon name="trash" size={18} /></button>
              </div>
            ))}
          </section>
          <section className="panel stack gap-md">
            <h2 className="h4">مجموعات الخيارات</h2>
            {['إضافات (اختياري · متعدد)', 'صوصات (اختياري · متعدد)', 'مشروب (اختياري · واحد)'].map((g) => (
              <label key={g} className="option checkbox is-checked"><input type="checkbox" defaultChecked /><span className="mark"><Icon name="check" strokeWidth={3} /></span><span className="option-label">{g}</span></label>
            ))}
          </section>
        </div>
        <div className="stack gap-lg">
          <section className="panel stack gap-md">
            <h2 className="h4">صورة المنتج</h2>
            <div className="upload-box">
              {p?.image ? <img src={p.image} alt="" /> : <><Icon name="upload" size={32} /><span>اسحب الصورة هنا أو اضغط للرفع</span><span className="caption">JPG / PNG / WebP · 1200×1200 بحد أقصى 2MB</span></>}
            </div>
          </section>
          <section className="panel stack gap-md">
            <h2 className="h4">الحالة</h2>
            <div className="row between"><span>متاح للطلب</span><Toggle checked={available} onChange={setAvailable} label="متاح للطلب" /></div>
            <div className="field"><label htmlFor="pb">شارة</label>
              <select id="pb" className="select" defaultValue={p?.badge || ''}><option value="">من غير</option><option value="best">الأكثر طلبًا</option><option value="new">جديد</option><option value="featured">مميز</option></select>
            </div>
          </section>
          <Notice tone="info" icon="info">الحفظ محتاج ربط بالـ API — الشاشة دي بتوضح الشكل والتحقق.</Notice>
        </div>
      </div>
    </form>
  );
}

/* ---------------- A6 · Categories ---------------- */
export function Categories() {
  const [cats, setCats] = useState(CATEGORIES.map((c) => ({ ...c, visible: true })));
  const move = (i, d) => { const a = [...cats]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; setCats(a); };
  return (
    <>
      <PageHead title="الأقسام" sub="الترتيب هنا هو ترتيب الأقسام في المنيو"><button type="button" className="btn btn--primary"><Icon name="plus" />قسم جديد</button></PageHead>
      <div className="panel panel--flush">
        <table className="table">
          <thead><tr><th>#</th><th>القسم</th><th>عدد الأصناف</th><th>ظاهر في الموقع</th><th>الترتيب</th></tr></thead>
          <tbody>
            {cats.map((c, i) => (
              <tr key={c.id}>
                <td className="caption">{i + 1}</td>
                <td><div className="row gap-md">{c.image ? <img src={c.image} alt="" width="40" height="40" className="thumb" /> : <span className="thumb thumb--ph"><Icon name={c.icon} size={18} /></span>}<strong>{c.name}</strong></div></td>
                <td>{PRODUCTS.filter((p) => p.cat === c.id).length}</td>
                <td><Toggle checked={c.visible} onChange={(v) => setCats(cats.map((x) => (x.id === c.id ? { ...x, visible: v } : x)))} label={`إظهار ${c.name}`} /></td>
                <td><div className="row gap-xs">
                  <button type="button" className="icon-btn" aria-label="لفوق" onClick={() => move(i, -1)} disabled={i === 0}><Icon name="chevronDown" size={18} style={{ transform: 'rotate(180deg)' }} /></button>
                  <button type="button" className="icon-btn" aria-label="لتحت" onClick={() => move(i, 1)} disabled={i === cats.length - 1}><Icon name="chevronDown" size={18} /></button>
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/* ---------------- A7 · Inventory ---------------- */
export function Inventory() {
  const st = { ok: ['متوفر', 'badge--discount'], low: ['قرب يخلص', 'badge--warning'], out: ['خلص', 'badge--featured'] };
  return (
    <>
      <PageHead title="المخزون" sub="الخامات الأساسية · تنبيه لما توصل للحد الأدنى"><DemoTag /><button type="button" className="btn btn--primary"><Icon name="plus" />تحديث كمية</button></PageHead>
      <Notice tone="warning" icon="alert">صوص شيدر خلص — الأصناف اللي بتستخدمه هتتعلّم "غير متاح" تلقائيًا لما يتربط الباك إند.</Notice>
      <div className="panel panel--flush" style={{ marginTop: 16 }}>
        <table className="table">
          <thead><tr><th>الخامة</th><th>الكمية</th><th>الحد الأدنى</th><th>المستوى</th><th>الحالة</th></tr></thead>
          <tbody>
            {DEMO_INVENTORY.map((i) => (
              <tr key={i.item}>
                <td><strong>{i.item}</strong></td>
                <td>{i.qty} {i.unit}</td>
                <td className="caption">{i.min} {i.unit}</td>
                <td style={{ minWidth: 140 }}><div className={`meter meter--${i.status}`}><span style={{ width: `${Math.min(100, (i.qty / (i.min * 2)) * 100)}%` }} /></div></td>
                <td><span className={`badge ${st[i.status][1]}`}>{st[i.status][0]}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
