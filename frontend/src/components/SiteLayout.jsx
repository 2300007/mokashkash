import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import Icon from './Icon.jsx';
import { Logo, Toast } from './ui.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { currency, telHref } from '../lib/constants.js';

const NAV = [
  { to: '/', label: 'الرئيسية', end: true },
  { to: '/menu', label: 'المنيو' },
  { to: '/offers', label: 'العروض' },
  { to: '/branches', label: 'الفرع' },
  { to: '/contact', label: 'تواصل معنا' },
];

function TopStrip() {
  const { restaurant: R } = useStore();
  return (
    <div className="top-strip hide-mobile">
      <div className="container row between">
        <span className="row gap-sm"><Icon name="pin" size={16} />{R.shortAddress || 'مكشكش'} · اطلب أونلاين توصيل أو استلام</span>
        {R.phones?.[0] && <a href={telHref(R.phones[0])} className="row gap-sm ltr"><Icon name="phone" size={16} />{R.phones[0]}</a>}
      </div>
    </div>
  );
}

function Header() {
  const { totals } = useStore();
  const navigate = useNavigate();
  return (
    <header className="site-header">
      <div className="container row between site-header__inner">
        <div className="row gap-2xl">
          <Logo size={64} />
          <nav className="site-nav hide-mobile" aria-label="القائمة الرئيسية">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className="site-nav__link">{n.label}</NavLink>
            ))}
          </nav>
        </div>

        <div className="row gap-md">
          <Link to="/orders" className="row gap-sm label-m hide-mobile header-login"><Icon name="receipt" size={20} />طلباتي</Link>
          <button type="button" className="cart-pill" onClick={() => navigate('/cart')} aria-label={`السلة — ${totals.count} أصناف`}>
            <Icon name="bag" size={20} />
            <span className="hide-mobile">{currency(totals.subtotal)}</span>
            {totals.count > 0 && <span className="cart-pill__count">{totals.count}</span>}
          </button>
          <Link to="/menu" className="btn btn--primary hide-mobile"><Icon name="plus" />اطلب دلوقتي</Link>
          <Link to="/branches" className="icon-btn hide-desktop" aria-label="الفرع والتواصل"><Icon name="phone" /></Link>
        </div>
      </div>
    </header>
  );
}

function BottomNav() {
  const items = [
    { to: '/', label: 'الرئيسية', icon: 'home', end: true },
    { to: '/menu', label: 'المنيو', icon: 'grid' },
    { to: '/offers', label: 'العروض', icon: 'tag' },
    { to: '/orders', label: 'طلباتي', icon: 'receipt' },
  ];
  return (
    <nav className="bottom-nav hide-desktop" aria-label="التنقل">
      {items.map((i) => (
        <NavLink key={i.to} to={i.to} end={i.end} className="bottom-nav__item">
          <span className="bottom-nav__pill"><Icon name={i.icon} /></span>
          <span>{i.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

function FloatingCart() {
  const { totals } = useStore();
  const { pathname } = useLocation();
  const hidden = ['/cart', '/checkout', '/order', '/track', '/rate', '/thanks', '/product'].some((p) => pathname.startsWith(p));
  if (totals.count === 0 || hidden) return null;
  return (
    <Link to="/cart" className="floating-cart hide-desktop">
      <span className="floating-cart__count">{totals.count}</span>
      <span className="grow">شوف السلة</span>
      <strong>{currency(totals.subtotal)}</strong>
    </Link>
  );
}

function Footer() {
  const { restaurant: R, categories } = useStore();
  const social = [['tiktok', 'TikTok'], ['instagram', 'Instagram'], ['facebook', 'Facebook']].filter(([k]) => R.social?.[k]);
  return (
    <footer className="site-footer">
      <div className="container site-footer__grid">
        <div className="stack gap-md">
          <img src="/images/logo.png" alt="مكشكش" width="96" height="84" className="footer-logo" />
          <p className="muted-inverse">{R.name} — {R.tagline}. {R.address}.</p>
        </div>
        <div className="stack gap-sm">
          <h3 className="label-l">المنيو</h3>
          {categories.filter((c) => !c.compact).slice(0, 5).map((c) => <Link key={c.id} to={`/menu#${c.id}`} className="footer-link">{c.name}</Link>)}
        </div>
        <div className="stack gap-sm">
          <h3 className="label-l">تواصل معنا</h3>
          {(R.phones || []).map((p) => <a key={p} href={telHref(p)} className="footer-link ltr">{p}</a>)}
          <span className="footer-link">اطلب واتساب أو تليفون أو أونلاين</span>
        </div>
        {social.length > 0 && (
          <div className="stack gap-sm">
            <h3 className="label-l">تابعنا</h3>
            {social.map(([k, label]) => <a key={k} href={R.social[k]} target="_blank" rel="noreferrer" className="footer-link row gap-sm"><Icon name={k} size={18} />{label}</a>)}
          </div>
        )}
      </div>
      <div className="container row between wrap gap-md site-footer__bottom">
        <span>© {new Date().getFullYear()} Mokashkash. كل الحقوق محفوظة.</span>
        <span className="row gap-md"><Link to="/terms">الشروط</Link>·<Link to="/terms">سياسة الخصوصية</Link>·<Link to="/terms">سياسة الاسترجاع</Link>·<Link to="/admin">دخول الإدارة</Link></span>
      </div>
    </footer>
  );
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (el) { el.scrollIntoView(); return; }
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, hash]);
  return null;
}

function BootGate({ children }) {
  const { ready, bootError, reloadBoot } = useStore();
  if (ready) return children;
  if (bootError) {
    return (
      <div className="container">
        <div className="state">
          <span className="state-icon"><Icon name="wifiOff" /></span>
          <h1 className="h2">مش قادرين نوصل للمنيو دلوقتي</h1>
          <p className="muted">{bootError.message}</p>
          <button type="button" className="btn btn--primary" onClick={reloadBoot}><Icon name="refresh" />جرّب تاني</button>
        </div>
      </div>
    );
  }
  return (
    <div className="container page-pad" aria-busy="true" aria-label="جاري التحميل">
      <div className="skeleton" style={{ height: 280, borderRadius: 24, marginBottom: 24 }} />
      <div className="product-grid">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton" style={{ height: 240, borderRadius: 16 }} />)}</div>
    </div>
  );
}

function ClosedBanner() {
  const { orderingOpen, ordering, ready } = useStore();
  if (!ready || orderingOpen) return null;
  return (
    <div className="closed-banner" role="status">
      <Icon name="clock" size={18} /> {ordering.reason || 'الطلب أونلاين متوقف مؤقتًا'} — تقدر تتصفح المنيو وتطلب أول ما نفتح.
    </div>
  );
}

export default function SiteLayout() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true); const off = () => setOnline(false);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  return (
    <div className="site">
      <ScrollToTop />
      <a href="#main" className="skip-link">انتقل للمحتوى</a>
      <TopStrip />
      <Header />
      <ClosedBanner />
      {!online && <div className="closed-banner closed-banner--offline" role="alert"><Icon name="wifiOff" size={18} /> مفيش اتصال بالإنترنت — هنكمل أول ما النت يرجع.</div>}
      <main id="main" className="site-main">
        <BootGate><Outlet /></BootGate>
      </main>
      <Footer />
      <FloatingCart />
      <BottomNav />
      <Toast />
    </div>
  );
}
