import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import Icon from './Icon.jsx';
import { Logo, Toast } from './ui.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { RESTAURANT, currency } from '../data/restaurant.js';
import { CATEGORIES } from '../data/menu.js';

const NAV = [
  { to: '/', label: 'الرئيسية', end: true },
  { to: '/menu', label: 'المنيو' },
  { to: '/offers', label: 'العروض' },
  { to: '/branches', label: 'الفروع' },
  { to: '/contact', label: 'تواصل معنا' },
];

function TopStrip() {
  return (
    <div className="top-strip hide-mobile">
      <div className="container row between">
        <span className="row gap-sm"><Icon name="pin" size={16} />{RESTAURANT.branch.short} · اطلب أونلاين توصيل أو استلام</span>
        <a href={`tel:${RESTAURANT.phones[0].replace(/\s/g, '')}`} className="row gap-sm ltr"><Icon name="phone" size={16} />{RESTAURANT.phones[0]}</a>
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
          <Link to="/login" className="row gap-sm label-m hide-mobile header-login"><Icon name="user" size={20} />تسجيل الدخول</Link>
          <button type="button" className="cart-pill" onClick={() => navigate('/cart')} aria-label={`السلة — ${totals.count} أصناف`}>
            <Icon name="bag" size={20} />
            <span className="hide-mobile">{currency(totals.subtotal)}</span>
            {totals.count > 0 && <span className="cart-pill__count">{totals.count}</span>}
          </button>
          <Link to="/menu" className="btn btn--primary hide-mobile"><Icon name="plus" />اطلب دلوقتي</Link>
          <Link to="/account" className="icon-btn hide-desktop" aria-label="حسابي"><Icon name="user" /></Link>
        </div>
      </div>
    </header>
  );
}

function BottomNav() {
  const items = [
    { to: '/', label: 'الرئيسية', icon: 'home', end: true },
    { to: '/menu', label: 'المنيو', icon: 'grid' },
    { to: '/track', label: 'طلباتي', icon: 'receipt' },
    { to: '/account', label: 'حسابي', icon: 'user' },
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
  const hidden = ['/cart', '/checkout', '/order', '/track', '/rate', '/thanks'].some((p) => pathname.startsWith(p)) || pathname.startsWith('/product');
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
  return (
    <footer className="site-footer">
      <div className="container site-footer__grid">
        <div className="stack gap-md">
          <img src={`${import.meta.env.BASE_URL}images/logo.png`} alt="مكشكش" width="96" height="84" className="footer-logo" />
          <p className="muted-inverse">{RESTAURANT.name} — {RESTAURANT.tagline}. {RESTAURANT.branch.address}.</p>
        </div>
        <div className="stack gap-sm">
          <h3 className="label-l">المنيو</h3>
          {CATEGORIES.slice(0, 5).map((c) => <Link key={c.id} to={`/menu#${c.id}`} className="footer-link">{c.name}</Link>)}
        </div>
        <div className="stack gap-sm">
          <h3 className="label-l">تواصل معنا</h3>
          {RESTAURANT.phones.map((p) => <a key={p} href={`tel:${p.replace(/\s/g, '')}`} className="footer-link ltr">{p}</a>)}
          <span className="footer-link">اطلب واتساب أو تليفون أو أونلاين</span>
        </div>
        <div className="stack gap-sm">
          <h3 className="label-l">تابعنا</h3>
          <a href={RESTAURANT.social.tiktok} className="footer-link row gap-sm"><Icon name="tiktok" size={18} />TikTok</a>
          <a href={RESTAURANT.social.instagram} className="footer-link row gap-sm"><Icon name="instagram" size={18} />Instagram</a>
          <a href={RESTAURANT.social.facebook} className="footer-link row gap-sm"><Icon name="facebook" size={18} />Facebook</a>
        </div>
      </div>
      <div className="container row between wrap gap-md site-footer__bottom">
        <span>© 2026 Mokashkash. كل الحقوق محفوظة.</span>
        <span className="row gap-md"><Link to="/terms">الشروط</Link>·<Link to="/terms">سياسة الخصوصية</Link>·<Link to="/terms">سياسة الاسترجاع</Link>·<Link to="/admin">لوحة التحكم</Link></span>
      </div>
    </footer>
  );
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) { el.scrollIntoView(); return; }
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, hash]);
  return null;
}

function ClosedBanner() {
  const { orderingOpen } = useStore();
  if (orderingOpen) return null;
  return (
    <div className="closed-banner" role="status">
      <Icon name="clock" size={18} /> الطلب أونلاين متوقف مؤقتًا دلوقتي — تقدر تتصفح المنيو وتطلب أول ما نفتح.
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
        <Outlet />
      </main>
      <Footer />
      <FloatingCart />
      <BottomNav />
      <Toast />
    </div>
  );
}
