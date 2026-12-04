import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import { EmptyState, ProductCard } from '../../components/ui.jsx';
import { CATEGORIES, PRODUCTS } from '../../data/menu.js';
import useQuickAdd from '../../hooks/useQuickAdd.js';

const norm = (s) => s.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();

export default function Menu() {
  const quickAdd = useQuickAdd();
  const [params] = useSearchParams();
  const [q, setQ] = useState('');
  const [active, setActive] = useState(CATEGORIES[0].id);
  const [loading, setLoading] = useState(true);
  const searchRef = useRef(null);

  // محاكاة تحميل (Skeleton) — مع الباك إند ده هيبقى وقت جلب المنيو
  useEffect(() => { const t = setTimeout(() => setLoading(false), 450); return () => clearTimeout(t); }, []);
  useEffect(() => { if (params.get('focus') === 'search') searchRef.current?.focus(); }, [params]);

  const filtered = useMemo(() => {
    if (!q.trim()) return null;
    const n = norm(q.trim());
    return PRODUCTS.filter((p) => norm(p.name).includes(n) || norm(p.desc).includes(n));
  }, [q]);

  // تفعيل التاب حسب القسم الظاهر
  useEffect(() => {
    if (filtered) return undefined;
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' },
    );
    CATEGORIES.forEach((c) => { const el = document.getElementById(c.id); if (el) obs.observe(el); });
    return () => obs.disconnect();
  }, [filtered, loading]);

  const jump = (id) => {
    setActive(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="menu-page">
      <div className="menu-head">
        <div className="container stack gap-md">
          <div className="row between wrap gap-md">
            <h1 className="display-m">المنيو</h1>
            <span className="caption">الأسعار بالجنيه المصري · الصور للتوضيح</span>
          </div>
          <label className="search-box">
            <Icon name="search" />
            <span className="sr-only">دوّر في المنيو</span>
            <input ref={searchRef} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="دوّر على ساندوتش، وجبة، صوص…" />
            {q && <button type="button" onClick={() => setQ('')} aria-label="امسح البحث"><Icon name="x" /></button>}
          </label>
          {!filtered && (
            <div className="chips" role="tablist" aria-label="أقسام المنيو">
              {CATEGORIES.map((c) => (
                <button key={c.id} type="button" role="tab" aria-selected={active === c.id} className={`chip ${active === c.id ? 'is-active' : ''}`} onClick={() => jump(c.id)}>
                  {c.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="container menu-body">
        {loading ? (
          <div className="product-grid" aria-busy="true" aria-label="جاري تحميل المنيو">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="card" style={{ overflow: 'hidden' }}>
                <div className="skeleton" style={{ aspectRatio: '4/3', borderRadius: 0 }} />
                <div className="stack gap-sm" style={{ padding: 16 }}>
                  <div className="skeleton" style={{ height: 18, width: '60%' }} />
                  <div className="skeleton" style={{ height: 14 }} />
                  <div className="skeleton" style={{ height: 24, width: '35%' }} />
                </div>
              </div>
            ))}
          </div>
        ) : filtered ? (
          filtered.length ? (
            <section className="stack gap-lg">
              <h2 className="h3">نتايج البحث عن “{q}” <span className="subtle body-s">({filtered.length})</span></h2>
              <div className="product-grid">{filtered.map((p) => <ProductCard key={p.id} product={p} onAdd={quickAdd} />)}</div>
            </section>
          ) : (
            <EmptyState
              icon="search"
              title="مش لاقيين اللي بتدور عليه"
              text={`مفيش أصناف بالاسم “${q}”. جرّب كلمة تانية زي: بيج، ريزو، بطاطس.`}
              action={<button type="button" className="btn btn--secondary" onClick={() => setQ('')}>امسح البحث</button>}
            />
          )
        ) : (
          CATEGORIES.map((c) => {
            const items = PRODUCTS.filter((p) => p.cat === c.id);
            const compact = ['extras', 'sauces', 'drinks'].includes(c.id);
            return (
              <section key={c.id} id={c.id} className="menu-section">
                <h2 className="h2 menu-section__title">{c.name}<span className="subtle body-s">{items.length} صنف</span></h2>
                {compact ? (
                  <div className="mini-grid">
                    {items.map((p) => (
                      <div key={p.id} className="mini-item">
                        <span className="label-l">{p.name}</span>
                        <span className="row gap-sm">
                          <span className="body-s muted">{p.sizes.map((s) => `${p.sizes.length > 1 ? s.label + ' ' : ''}${s.price}`).join(' / ')} ج.م</span>
                          <button type="button" className="mini-add" onClick={() => quickAdd(p)} aria-label={`أضف ${p.name}`}><Icon name="plus" /></button>
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="product-grid">{items.map((p) => <ProductCard key={p.id} product={p} onAdd={quickAdd} />)}</div>
                )}
              </section>
            );
          })
        )}
      </div>
    </div>
  );
}
