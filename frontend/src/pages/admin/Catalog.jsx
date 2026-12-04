import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import { Badge, ErrorState, Loading, Notice, Toggle } from '../../components/ui.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { api, del, patch, post, put } from '../../lib/api.js';
import { basePrice, currency, fmtDateTime } from '../../lib/constants.js';
import useApi from '../../lib/useApi.js';
import { PageHead, useAdmin, useLive } from './AdminLayout.jsx';

/* ---------------- A4 · Products ---------------- */
export function Products() {
  const { showToast } = useStore();
  const { data, setData, error, loading, reload } = useApi('/admin/catalog');
  const [cat, setCat] = useState('all');
  const [q, setQ] = useState('');
  useLive('catalog', () => reload({ silent: true }));
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !data) return <Loading />;
  const list = data.products.filter((p) => (cat === 'all' ? true : cat === 'off' ? p.soldOut : p.cat === cat) && p.name.includes(q.trim()));
  const toggle = async (p) => {
    try {
      await patch(`/admin/products/${p.id}/availability`, { available: p.soldOut });
      setData((d) => ({ ...d, products: d.products.map((x) => (x.id === p.id ? { ...x, soldOut: !p.soldOut } : x)) }));
      showToast(`${p.name}: ${p.soldOut ? 'متاح' : 'غير متاح'}`);
    } catch (e) { showToast(e.message); }
  };
  return (
    <>
      <PageHead title="المنتجات" sub={`${data.products.length} صنف · أي تعديل بيظهر في الموقع فورًا`}>
        <Link to="/admin/products/new" className="btn btn--primary"><Icon name="plus" />إضافة منتج</Link>
      </PageHead>
      <div className="toolbar">
        <label className="admin-search admin-search--light"><Icon name="search" size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="دوّر باسم المنتج" aria-label="دوّر باسم المنتج" /></label>
        <div className="chips">
          <button type="button" className={`chip ${cat === 'all' ? 'is-active' : ''}`} onClick={() => setCat('all')}>الكل</button>
          {data.categories.map((c) => <button key={c.id} type="button" className={`chip ${cat === c.id ? 'is-active' : ''}`} onClick={() => setCat(c.id)}>{c.name}</button>)}
          <button type="button" className={`chip ${cat === 'off' ? 'is-active' : ''}`} onClick={() => setCat('off')}><Icon name="alert" size={16} />غير متاح</button>
        </div>
      </div>
      <div className="panel panel--flush">
        <table className="table table--products">
          <thead><tr><th>المنتج</th><th>القسم</th><th>السعر</th><th>المقاسات</th><th>متاح</th><th aria-label="إجراءات" /></tr></thead>
          <tbody>
            {list.map((p) => (
              <tr key={p.id} className={p.soldOut ? 'is-muted' : ''}>
                <td><div className="row gap-md">{p.image ? <img src={p.image} alt="" width="48" height="48" className="thumb" /> : <span className="thumb thumb--ph"><Icon name="image" size={18} /></span>}<div><strong>{p.name}</strong>{p.badge && <div><Badge type={p.badge} /></div>}</div></div></td>
                <td>{data.categories.find((c) => c.id === p.cat)?.name}</td>
                <td className="label-m">{currency(basePrice(p))}</td>
                <td className="caption">{p.sizes.map((s) => `${s.label} ${s.price}`).join(' · ')}</td>
                <td><Toggle checked={!p.soldOut} onChange={() => toggle(p)} label={`إتاحة ${p.name}`} /></td>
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
  const isNew = id === 'new';
  const navigate = useNavigate();
  const { showToast } = useStore();
  const { data, error, loading, reload } = useApi('/admin/catalog');
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const fileRef = useRef(null);

  useEffect(() => {
    if (!data || f) return;
    const p = isNew ? null : data.products.find((x) => x.id === id);
    if (!isNew && !p) return;
    setF(p ? { ...p, sizes: p.sizes.map((s) => ({ ...s })) } : { name: '', nameEn: '', desc: '', cat: data.categories[0]?.id, sizes: [{ id: 'U', label: '', price: '' }], options: '', badge: '', image: '', soldOut: false });
  }, [data, f, id, isNew]);

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !data) return <Loading />;
  if (!f) return <ErrorState error={{ status: 404, message: 'المنتج ده مش موجود' }} />;
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e?.target ? e.target.value : e }));
  const setSize = (i, k, v) => setF((x) => ({ ...x, sizes: x.sizes.map((s, j) => (j === i ? { ...s, [k]: v } : s)) }));

  const upload = async (file) => {
    if (!file) return;
    const fd = new FormData(); fd.append('image', file);
    setBusy(true);
    try { const r = await api('/admin/upload', { method: 'POST', body: fd }); setF((x) => ({ ...x, image: r.url })); } catch (e) { showToast(e.message); } finally { setBusy(false); }
  };
  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    const body = { ...f, sizes: f.sizes.map((s, i) => ({ id: s.id || `S${i + 1}`, label: s.label, price: Number(s.price) })) };
    try {
      await (isNew ? post('/admin/products', body) : put(`/admin/products/${id}`, body));
      showToast('اتحفظ المنتج ✓');
      navigate('/admin/products');
    } catch (e2) { setErr(e2.message); setBusy(false); }
  };
  const remove = async () => {
    if (!window.confirm(`تشيل "${f.name}" من المنيو؟ الطلبات القديمة مش هتتأثر.`)) return;
    try { await del(`/admin/products/${id}`); showToast('اتشال من المنيو'); navigate('/admin/products'); } catch (e) { showToast(e.message); }
  };

  return (
    <form onSubmit={save}>
      <PageHead title={isNew ? 'إضافة منتج' : `تعديل: ${f.name}`} sub="الحقول المطلوبة عليها *">
        {!isNew && <button type="button" className="btn btn--danger-outline" onClick={remove}><Icon name="trash" />شيل من المنيو</button>}
        <Link to="/admin/products" className="btn btn--secondary">إلغاء</Link>
        <button type="submit" className="btn btn--primary" disabled={busy}><Icon name="check" />{busy ? 'جاري الحفظ…' : 'حفظ'}</button>
      </PageHead>
      {err && <Notice tone="danger" icon="alert">{err}</Notice>}
      <div className="admin-grid-form">
        <div className="stack gap-lg">
          <section className="panel stack gap-md">
            <h2 className="h4">البيانات الأساسية</h2>
            <div className="field"><label htmlFor="pn">اسم المنتج *</label><input id="pn" className="input" value={f.name} onChange={set('name')} required maxLength={80} /></div>
            <div className="field"><label htmlFor="pe">الاسم بالإنجليزي</label><input id="pe" className="input" dir="ltr" value={f.nameEn || ''} onChange={set('nameEn')} placeholder="Big Mokashkash" maxLength={80} /></div>
            <div className="field"><label htmlFor="pd">الوصف</label><textarea id="pd" className="textarea" value={f.desc || ''} onChange={set('desc')} maxLength={300} /></div>
            <div className="form-grid">
              <div className="field"><label htmlFor="pc">القسم *</label>
                <select id="pc" className="select" value={f.cat} onChange={set('cat')}>{data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
              </div>
              <div className="field"><label htmlFor="po">خيارات صفحة المنتج</label>
                <select id="po" className="select" value={f.options || ''} onChange={set('options')}>
                  <option value="">من غير خيارات</option>
                  <option value="sandwich">ساندوتش (إضافات + صوصات + مشروب)</option>
                  <option value="meal">وجبة (إضافات + صوصات + مشروب)</option>
                  <option value="side">جانبي (من غير إضافات)</option>
                </select>
              </div>
            </div>
          </section>
          <section className="panel stack gap-md">
            <div className="row between"><h2 className="h4">المقاسات والأسعار *</h2><button type="button" className="btn btn--ghost btn--sm" onClick={() => setF((x) => ({ ...x, sizes: [...x.sizes, { id: `S${x.sizes.length + 1}`, label: '', price: '' }] }))}><Icon name="plus" />مقاس</button></div>
            {f.sizes.map((s, i) => (
              <div key={i} className="row gap-sm">
                <input className="input" aria-label="اسم المقاس" value={s.label} onChange={(e) => setSize(i, 'label', e.target.value)} placeholder="سنجل / دبل / M / L" required maxLength={40} />
                <input className="input" aria-label="السعر" value={s.price} onChange={(e) => setSize(i, 'price', e.target.value)} type="number" min="0" placeholder="السعر" required style={{ maxWidth: 140 }} />
                <button type="button" className="icon-btn" aria-label="احذف المقاس" disabled={f.sizes.length === 1} onClick={() => setF((x) => ({ ...x, sizes: x.sizes.filter((_, j) => j !== i) }))}><Icon name="trash" size={18} /></button>
              </div>
            ))}
            <p className="caption">أول مقاس هو الافتراضي. السعر بالجنيه.</p>
          </section>
        </div>
        <div className="stack gap-lg">
          <section className="panel stack gap-md">
            <h2 className="h4">صورة المنتج</h2>
            <button type="button" className="upload-box" onClick={() => fileRef.current?.click()} disabled={busy}>
              {f.image ? <img src={f.image} alt="" /> : <><Icon name="upload" size={32} /><span>اضغط لرفع صورة</span><span className="caption">JPG / PNG / WebP · بحد أقصى 2MB</span></>}
            </button>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => upload(e.target.files[0])} />
            {f.image && <button type="button" className="btn btn--ghost btn--sm" onClick={() => setF((x) => ({ ...x, image: '' }))}><Icon name="trash" />شيل الصورة</button>}
          </section>
          <section className="panel stack gap-md">
            <h2 className="h4">الحالة</h2>
            <div className="row between"><span>متاح للطلب</span><Toggle checked={!f.soldOut} onChange={(v) => setF((x) => ({ ...x, soldOut: !v }))} label="متاح للطلب" /></div>
            <div className="field"><label htmlFor="pb">شارة</label>
              <select id="pb" className="select" value={f.badge || ''} onChange={set('badge')}><option value="">من غير</option><option value="best">الأكثر طلبًا</option><option value="new">جديد</option><option value="featured">مميز</option></select>
            </div>
          </section>
        </div>
      </div>
    </form>
  );
}

/* ---------------- A6 · Categories ---------------- */
export function Categories() {
  const { showToast } = useStore();
  const { data, setData, error, loading, reload } = useApi('/admin/catalog');
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !data) return <Loading />;
  const cats = data.categories;
  const run = async (fn, msg) => { try { await fn(); if (msg) showToast(msg); reload({ silent: true }); } catch (e) { showToast(e.message); } };
  const move = (i, d) => {
    const a = [...cats]; const j = i + d;
    if (j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j], a[i]];
    setData((x) => ({ ...x, categories: a }));
    run(() => post('/admin/categories/reorder', { ids: a.map((c) => c.id) }));
  };
  const add = () => {
    const name = window.prompt('اسم القسم الجديد؟');
    if (name?.trim()) run(() => post('/admin/categories', { name: name.trim() }), 'اتضاف القسم');
  };
  const rename = (c) => {
    const name = window.prompt('الاسم الجديد', c.name);
    if (name?.trim() && name !== c.name) run(() => put(`/admin/categories/${c.id}`, { name: name.trim() }), 'اتغيّر الاسم');
  };
  return (
    <>
      <PageHead title="الأقسام" sub="الترتيب هنا هو ترتيب الأقسام في المنيو"><button type="button" className="btn btn--primary" onClick={add}><Icon name="plus" />قسم جديد</button></PageHead>
      <div className="panel panel--flush">
        <table className="table">
          <thead><tr><th>#</th><th>القسم</th><th>عدد الأصناف</th><th>ظاهر في الموقع</th><th>عرض مختصر</th><th>الترتيب</th><th aria-label="إجراءات" /></tr></thead>
          <tbody>
            {cats.map((c, i) => (
              <tr key={c.id} className={!c.visible ? 'is-muted' : ''}>
                <td className="caption">{i + 1}</td>
                <td><div className="row gap-md">{c.image ? <img src={c.image} alt="" width="40" height="40" className="thumb" /> : <span className="thumb thumb--ph"><Icon name={c.icon} size={18} /></span>}<strong>{c.name}</strong></div></td>
                <td>{data.products.filter((p) => p.cat === c.id).length}</td>
                <td><Toggle checked={c.visible} onChange={(v) => run(() => put(`/admin/categories/${c.id}`, { visible: v }), v ? 'القسم ظاهر' : 'القسم اتخفى')} label={`إظهار ${c.name}`} /></td>
                <td><Toggle checked={c.compact} onChange={(v) => run(() => put(`/admin/categories/${c.id}`, { compact: v }))} label={`عرض مختصر ${c.name}`} /></td>
                <td><div className="row gap-xs">
                  <button type="button" className="icon-btn" aria-label="لفوق" onClick={() => move(i, -1)} disabled={i === 0}><Icon name="chevronDown" size={18} style={{ transform: 'rotate(180deg)' }} /></button>
                  <button type="button" className="icon-btn" aria-label="لتحت" onClick={() => move(i, 1)} disabled={i === cats.length - 1}><Icon name="chevronDown" size={18} /></button>
                </div></td>
                <td><button type="button" className="icon-btn" aria-label={`تعديل اسم ${c.name}`} onClick={() => rename(c)}><Icon name="pencil" size={18} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="caption">«عرض مختصر» = يظهر كقائمة أسماء وأسعار من غير صور (زي الإضافات والصوصات).</p>
    </>
  );
}

/* ---------------- A7 · Inventory ---------------- */
export function Inventory() {
  const { showToast } = useStore();
  const { can } = useAdmin();
  const { data, setData, error, loading, reload } = useApi('/admin/inventory');
  const [edit, setEdit] = useState({});
  const low = useMemo(() => (data || []).filter((i) => i.qty <= i.min_qty), [data]);
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !data) return <Loading />;
  const save = async (it) => {
    const v = edit[it.id];
    if (v == null || v === '') return;
    try {
      const u = await patch(`/admin/inventory/${it.id}`, { qty: Number(v) });
      setData((d) => d.map((x) => (x.id === u.id ? u : x)));
      setEdit((e) => ({ ...e, [it.id]: undefined }));
      showToast(`اتحدّث ${it.item}`);
    } catch (e) { showToast(e.message); }
  };
  const add = async () => {
    const item = window.prompt('اسم الخامة؟');
    if (!item?.trim()) return;
    const unit = window.prompt('الوحدة؟ (كجم / لتر / قطعة …)', 'كجم');
    const min = window.prompt('الحد الأدنى للتنبيه؟', '5');
    try { const n = await post('/admin/inventory', { item: item.trim(), unit, min_qty: Number(min) || 0 }); setData((d) => [...d, n]); } catch (e) { showToast(e.message); }
  };
  const status = (i) => (i.qty === 0 ? ['خلص', 'badge--featured', 'out'] : i.qty <= i.min_qty ? ['قرب يخلص', 'badge--warning', 'low'] : ['متوفر', 'badge--discount', 'ok']);
  return (
    <>
      <PageHead title="المخزون" sub="سجّل الكميات — بيوصلك تنبيه لما خامة توصل للحد الأدنى">
        {can('catalog') && <button type="button" className="btn btn--primary" onClick={add}><Icon name="plus" />خامة جديدة</button>}
      </PageHead>
      {low.length > 0 && <Notice tone="warning" icon="alert">{low.length} خامة تحت الحد الأدنى: {low.map((i) => i.item).join('، ')}. لو صنف معين مش متاح، اقفله من <Link to="/admin/products" className="brand">المنتجات</Link>.</Notice>}
      <div className="panel panel--flush">
        <table className="table">
          <thead><tr><th>الخامة</th><th>الكمية</th><th>الحد الأدنى</th><th>المستوى</th><th>الحالة</th><th>آخر تحديث</th></tr></thead>
          <tbody>
            {data.map((i) => {
              const [label, cls, tone] = status(i);
              return (
                <tr key={i.id}>
                  <td><strong>{i.item}</strong></td>
                  <td>
                    <div className="row gap-xs">
                      <input className="input input--sm" type="number" min="0" step="any" style={{ width: 90 }} aria-label={`كمية ${i.item}`}
                        value={edit[i.id] ?? i.qty} onChange={(e) => setEdit((x) => ({ ...x, [i.id]: e.target.value }))} onKeyDown={(e) => e.key === 'Enter' && save(i)} />
                      <span className="caption">{i.unit}</span>
                      {edit[i.id] != null && Number(edit[i.id]) !== i.qty && <button type="button" className="btn btn--primary btn--sm" onClick={() => save(i)}>حفظ</button>}
                    </div>
                  </td>
                  <td className="caption">{i.min_qty} {i.unit}</td>
                  <td style={{ minWidth: 120 }}><div className={`meter meter--${tone}`}><span style={{ width: `${Math.min(100, (i.qty / Math.max(1, i.min_qty * 2)) * 100)}%` }} /></div></td>
                  <td><span className={`badge ${cls}`}>{label}</span></td>
                  <td className="caption">{fmtDateTime(i.updated_at)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
