import { Link } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import { ProductCard } from '../../components/ui.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { basePrice, currency, telHref } from '../../lib/constants.js';
import useQuickAdd from '../../hooks/useQuickAdd.js';

const HERO_IMG = '/images/food/hero-bucket-and-sandwich.webp';

export default function Home() {
  const quickAdd = useQuickAdd();
  const { categories, products, bestSellers, byCategory, restaurant: R, ordering, home, coupons, zones } = useStore();
  const blocks = home.blocks || {};
  const combos = [...byCategory('meals'), ...byCategory('family')].filter((p) => !p.soldOut).slice(0, 4);
  const tiles = categories.filter((c) => c.image && !c.compact).slice(0, 8);
  const offer = coupons[0];
  const etaMin = zones.length ? Math.min(...zones.map((z) => z.etaMin)) : null;
  const etaMax = zones.length ? Math.max(...zones.map((z) => z.etaMax)) : null;
  const [t1, t2] = String(home.heroTitle || 'جعان؟\nمكشكش عندك!').split('\n');

  return (
    <>
      {/* ---------- Hero ---------- */}
      {blocks.hero !== false && <section className="hero">
        <div className="hero__stripes" aria-hidden="true" />
        <div className="container hero__inner">
          <div className="hero__copy">
            <span className="badge badge--best hero__eyebrow"><Icon name="bike" />اطلب أونلاين واستلم سخن</span>
            <h1 className="display-xl hero__title">{t1}{t2 && <><br />{t2}</>}</h1>
            <p className="body-l hero__text">{home.heroText}</p>
            <div className="row gap-md wrap">
              <Link to="/menu" className="btn btn--accent btn--lg"><Icon name="plus" />اطلب دلوقتي</Link>
              <Link to="/menu" className="btn btn--secondary btn--lg">شوف المنيو</Link>
            </div>
            <ul className="hero__facts">
              {etaMin != null && <li><Icon name="clock" size={18} />التوصيل خلال {etaMin}–{etaMax} دقيقة تقريبًا</li>}
              <li><Icon name="cash" size={18} />كاش عند الاستلام</li>
              <li><Icon name="user" size={18} />من غير ما تعمل حساب</li>
            </ul>
          </div>
          <div className="hero__media">
            <img src={HERO_IMG} alt="بوكس بروست مكشكش وساندوتش" width="800" height="533" fetchPriority="high" />
          </div>
        </div>
      </section>}

      {/* ---------- Search + categories ---------- */}
      {blocks.categories !== false && <section className="section">
        <div className="container stack gap-lg">
          <Link to="/menu?focus=search" className="search-fake"><Icon name="search" />دوّر على ساندوتش، وجبة، صوص…</Link>
          <div className="section-head">
            <h2 className="h2">اختار من المنيو</h2>
            <Link to="/menu" className="link-more">المنيو كامل<Icon name="chevronLeft" size={18} /></Link>
          </div>
          <div className="cat-tiles">
            {tiles.map((c) => (
              <Link key={c.id} to={`/menu#${c.id}`} className="cat-tile">
                <img src={c.image} alt="" loading="lazy" width="120" height="120" />
                <span>{c.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>}

      {/* ---------- Offer banner (أول كوبون شغّال) ---------- */}
      {blocks.offer !== false && offer && (
        <section className="section section--tight">
          <div className="container">
            <div className="offer-banner">
              <div className="stack gap-sm">
                <div className="row gap-sm wrap"><span className="badge badge--best">عرض</span></div>
                <h2 className="display-s">{offer.type === 'percent' ? `خصم ${offer.value}%` : `خصم ${currency(offer.value)}`}{offer.minOrder ? ` على طلبك فوق ${currency(offer.minOrder)}` : ' على طلبك'}</h2>
                <p>استخدم الكود <strong className="ltr coupon-code">{offer.code}</strong> في السلة</p>
              </div>
              <Link to="/offers" className="btn btn--dark">كل العروض</Link>
            </div>
          </div>
        </section>
      )}

      {/* ---------- Best sellers ---------- */}
      {blocks.bestSellers !== false && bestSellers.length > 0 && <section className="section">
        <div className="container stack gap-lg">
          <div className="section-head">
            <h2 className="h2">الأكثر طلبًا</h2>
            <Link to="/menu" className="link-more">شوف الكل<Icon name="chevronLeft" size={18} /></Link>
          </div>
          <div className="product-grid">
            {bestSellers.map((p) => <ProductCard key={p.id} product={p} onAdd={quickAdd} />)}
          </div>
        </div>
      </section>}

      {/* ---------- Combos ---------- */}
      {blocks.combos !== false && combos.length > 0 && <section className="section section--dark">
        <div className="container stack gap-lg">
          <div className="section-head">
            <h2 className="h2">وجبات وعائلي</h2>
            <Link to="/menu#meals" className="link-more link-more--inverse">كل الوجبات<Icon name="chevronLeft" size={18} /></Link>
          </div>
          <div className="combo-grid">
            {combos.map((p) => (
              <Link key={p.id} to={`/product/${p.id}`} className="combo-card">
                <img src={p.image} alt="" loading="lazy" width="400" height="400" />
                <div className="combo-card__body">
                  <h3 className="h4">{p.name}</h3>
                  <p className="body-s">{p.desc}</p>
                  <strong className="price-m">{currency(basePrice(p))}</strong>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>}

      {/* ---------- Why ---------- */}
      {blocks.why !== false && <section className="section">
        <div className="container">
          <h2 className="h2 text-center">ليه مكشكش؟</h2>
          <div className="why-grid">
            {[
              ['flame', 'بروست مقرمش', 'بيتقلي طازة لما تطلب، مش مستني في الفترينة.'],
              ['drop', 'صوصات مكشكش', 'شيدر، سبايسي، رانش، تومية… وصوص مكشكش البارد.'],
              ['bike', 'توصيل وتتبع', 'تابع طلبك خطوة بخطوة لحد ما يوصلك.'],
            ].map(([icon, t, d]) => (
              <div key={t} className="why-card">
                <span className="why-card__icon"><Icon name={icon} /></span>
                <h3 className="h4">{t}</h3>
                <p className="body-s muted">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>}

      {/* ---------- Restaurant info ---------- */}
      {blocks.info !== false && <section className="section section--tight">
        <div className="container">
          <div className="info-card">
            <div className="stack gap-sm grow">
              <h2 className="h3">{R.branchName}</h2>
              <p className="row gap-sm muted"><Icon name="pin" size={18} />{R.address}</p>
              {ordering.hoursText && <p className="row gap-sm muted"><Icon name="clock" size={18} />مواعيد العمل: {ordering.hoursText}</p>}
            </div>
            <div className="row gap-sm wrap">
              {R.phones?.[0] && <a className="btn btn--secondary" href={telHref(R.phones[0])}><Icon name="phone" /><span className="ltr">{R.phones[0]}</span></a>}
              <Link className="btn btn--dark" to="/branches"><Icon name="map" />الاتجاهات</Link>
            </div>
          </div>
        </div>
      </section>}
      <p className="sr-only">{products.length} صنف في المنيو</p>
    </>
  );
}
