import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import { Loading, Toast, Toggle } from '../../components/ui.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { adminToken, api, post, setUnauthorizedHandler } from '../../lib/api.js';

export const ADMIN_NAV = [
  { group: 'التشغيل', items: [
    { to: '/admin', label: 'نظرة عامة', icon: 'chart', end: true, perm: 'dashboard' },
    { to: '/admin/orders', label: 'الطلبات', icon: 'receipt', perm: 'orders', badge: 'pending' },
    { to: '/admin/kitchen', label: 'شاشة المطبخ', icon: 'chef', perm: 'kitchen' },
    { to: '/admin/delivery', label: 'التوصيل', icon: 'bike', perm: 'delivery' },
  ] },
  { group: 'المنيو', items: [
    { to: '/admin/products', label: 'المنتجات', icon: 'package', perm: 'catalog' },
    { to: '/admin/categories', label: 'الأقسام', icon: 'grid', perm: 'catalog' },
    { to: '/admin/inventory', label: 'المخزون', icon: 'box', perm: 'inventory' },
    { to: '/admin/offers', label: 'العروض والكوبونات', icon: 'tag', perm: 'offers' },
  ] },
  { group: 'العملاء', items: [
    { to: '/admin/customers', label: 'العملاء والرسائل', icon: 'users', perm: 'customers' },
    { to: '/admin/reviews', label: 'التقييمات', icon: 'star', perm: 'reviews' },
  ] },
  { group: 'الإدارة', items: [
    { to: '/admin/reports', label: 'التقارير', icon: 'trending', perm: 'reports' },
    { to: '/admin/cms', label: 'محتوى الموقع', icon: 'image', perm: 'cms' },
    { to: '/admin/staff', label: 'الموظفين والصلاحيات', icon: 'shield', perm: 'staff' },
    { to: '/admin/notifications', label: 'الإشعارات', icon: 'bell' },
    { to: '/admin/logs', label: 'سجل النشاط', icon: 'activity', perm: 'logs' },
    { to: '/admin/settings', label: 'الإعدادات', icon: 'settings' },
  ] },
];

/* ---------------- Admin session context ---------------- */
const AdminCtx = createContext(null);
export const useAdmin = () => useContext(AdminCtx);

/** اسمع للتحديثات اللحظية (طلبات / منيو / إعدادات) */
export function useLive(type, handler) {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    const fn = (e) => ref.current(e.detail);
    window.addEventListener(`mk:${type}`, fn);
    return () => window.removeEventListener(`mk:${type}`, fn);
  }, [type]);
}

function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.25].forEach((t) => {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.2, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.2);
      o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.22);
    });
  } catch { /* الصوت مش متاح */ }
}

/* ---------------- Login ---------------- */
function AdminLogin({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const r = await post('/admin/auth/login', { email, password }, { admin: false });
      adminToken.set(r.token);
      onLogin(r.user);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  return (
    <div className="login-page admin-login">
      <form className="login-card card card-pad stack gap-lg" onSubmit={submit}>
        <img src="/images/logo.png" alt="مكشكش" width="96" height="84" className="login-logo" />
        <div className="text-center stack gap-xs">
          <h1 className="h2">لوحة تحكم مكشكش</h1>
          <p className="muted body-s">للموظفين بس — سجّل دخول بحسابك</p>
        </div>
        <div className="field"><label htmlFor="a-email">الإيميل</label><input id="a-email" className="input" dir="ltr" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
        <div className="field"><label htmlFor="a-pass">الباسورد</label><input id="a-pass" className="input" dir="ltr" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
        {error && <span className="field-error" role="alert">{error}</span>}
        <button type="submit" className="btn btn--primary btn--lg" disabled={busy}>{busy ? 'جاري الدخول…' : 'دخول'}</button>
        <Link to="/" className="btn btn--ghost">رجوع للموقع</Link>
      </form>
    </div>
  );
}

/* أيقونة وعنوان التاب الخاصين بلوحة التحكم — بيرجعوا لأيقونة الموقع لما تخرج منها */
function useAdminIcon(pending) {
  useEffect(() => {
    const links = [...document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]')];
    const old = links.map((l) => l.getAttribute('href'));
    links.forEach((l) => l.setAttribute('href', l.getAttribute('href').replace('/icons/icon', '/icons/admin-icon')));
    const oldTitle = document.title;
    return () => {
      links.forEach((l, i) => l.setAttribute('href', old[i]));
      document.title = oldTitle;
    };
  }, []);
  useEffect(() => {
    document.title = `${pending ? `(${pending}) ` : ''}لوحة التحكم | مكشكش`;
  }, [pending]);
}

/* ---------------- Layout ---------------- */
export default function AdminLayout() {
  const { showToast } = useStore();
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(!!adminToken.get());
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [pending, setPending] = useState(0);
  const [ordering, setOrdering] = useState(null);
  const [live, setLive] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isKds = pathname.startsWith('/admin/kitchen');

  const logout = useCallback(() => { adminToken.set(null); setUser(null); }, []);
  useAdminIcon(pending);
  useEffect(() => { setUnauthorizedHandler(() => { adminToken.set(null); setUser(null); }); }, []);

  useEffect(() => {
    if (!adminToken.get()) { setChecking(false); return; }
    api('/admin/auth/me').then((r) => setUser(r.user)).catch(() => {}).finally(() => setChecking(false));
  }, []);

  const can = useCallback((perm) => !perm || !!user?.permissions.includes(perm), [user]);

  const refreshCounts = useCallback(() => {
    api('/admin/notifications').then((r) => setUnread(r.unread)).catch(() => {});
    if (can('orders')) api('/admin/orders?status=pending&limit=50').then((r) => setPending(r.orders.length)).catch(() => {});
    api('/admin/settings').then((s) => setOrdering(s.ordering)).catch(() => {});
  }, [can]);

  // اتصال لحظي (SSE) — بيعيد الاتصال تلقائيًا
  useEffect(() => {
    if (!user) return undefined;
    refreshCounts();
    const es = new EventSource(`/api/admin/stream?token=${encodeURIComponent(adminToken.get())}`);
    es.addEventListener('hello', () => setLive(true));
    es.onerror = () => setLive(false);
    const relay = (type) => es.addEventListener(type, (e) => {
      const data = JSON.parse(e.data || '{}');
      window.dispatchEvent(new CustomEvent(`mk:${type}`, { detail: data }));
      if (type === 'order') {
        if (data.isNew) { beep(); showToast(`طلب جديد #${data.code} 🔔`); }
        refreshCounts();
      }
      if (type === 'notification') setUnread((n) => n + 1);
    });
    ['order', 'notification', 'catalog', 'settings'].forEach(relay);
    return () => es.close();
  }, [user, refreshCounts, showToast]);

  // لو الصفحة مش مسموحة للدور ده → أول صفحة مسموحة
  useEffect(() => {
    if (!user) return;
    const item = ADMIN_NAV.flatMap((g) => g.items).find((i) => (i.end ? pathname === i.to : pathname.startsWith(i.to)));
    if (item && !can(item.perm)) {
      const first = ADMIN_NAV.flatMap((g) => g.items).find((i) => can(i.perm));
      navigate(first?.to || '/admin/notifications', { replace: true });
    }
  }, [user, pathname, can, navigate]);

  const toggleOrdering = async (v) => {
    try {
      const s = await post('/admin/ordering/open', { open: v });
      setOrdering(s);
      showToast(v ? 'استقبال الطلبات اشتغل' : 'الطلب أونلاين اتوقف مؤقتًا');
    } catch (e) { showToast(e.message); }
  };

  if (checking) return <Loading label="جاري التحقق من الدخول…" />;
  if (!user) return <><AdminLogin onLogin={setUser} /><Toast /></>;

  return (
    <AdminCtx.Provider value={{ user, can, logout, refreshCounts }}>
      <div className={`admin ${isKds ? 'admin--kds' : ''}`}>
        <aside className={`admin-side ${open ? 'is-open' : ''}`} aria-label="قائمة لوحة التحكم">
          <div className="admin-side__brand">
            <img src="/images/logo.png" alt="" width="44" height="40" />
            <div><strong>مكشكش</strong><span>لوحة التحكم</span></div>
          </div>
          <nav className="admin-side__nav">
            {ADMIN_NAV.map((g) => {
              const items = g.items.filter((i) => can(i.perm));
              if (!items.length) return null;
              return (
                <div key={g.group} className="admin-side__group">
                  <span className="admin-side__label">{g.group}</span>
                  {items.map((i) => {
                    const b = i.badge === 'pending' ? pending : 0;
                    return (
                      <NavLink key={i.to} to={i.to} end={i.end} className="admin-side__link" onClick={() => setOpen(false)}>
                        <Icon name={i.icon} size={20} />
                        <span className="grow">{i.label}</span>
                        {b ? <span className="admin-side__badge">{b}</span> : null}
                      </NavLink>
                    );
                  })}
                </div>
              );
            })}
          </nav>
          <div className="admin-side__foot">
            {ordering && (
              <div className="admin-side__accept">
                <div className="grow"><strong>استقبال الطلبات</strong><span>{ordering.open ? 'شغّال' : 'متوقف مؤقتًا'}</span></div>
                <Toggle checked={ordering.open} disabled={!['owner', 'manager', 'cashier'].includes(user.role)} onChange={toggleOrdering} label="استقبال الطلبات" />
              </div>
            )}
            <div className="row gap-md admin-side__user">
              <span className="avatar avatar--sm">{user.name[0]}</span>
              <div className="grow"><strong>{user.name}</strong><span>{user.roleLabel}</span></div>
              <button type="button" className="icon-btn icon-btn--dark" aria-label="تسجيل الخروج" onClick={logout}><Icon name="logout" size={18} /></button>
            </div>
          </div>
        </aside>
        {open && <button type="button" className="admin-scrim" aria-label="اقفل القائمة" onClick={() => setOpen(false)} />}

        <div className="admin-main">
          <header className="admin-top">
            <button type="button" className="icon-btn admin-burger" onClick={() => setOpen(true)} aria-label="افتح القائمة"><Icon name="menu" /></button>
            <form className="admin-search" onSubmit={(e) => { e.preventDefault(); const q = new FormData(e.currentTarget).get('q'); if (q) navigate(`/admin/orders?q=${encodeURIComponent(q)}`); }}>
              <Icon name="search" size={18} />
              <label className="sr-only" htmlFor="admin-q">بحث في الطلبات</label>
              <input id="admin-q" name="q" placeholder="دوّر برقم الطلب أو الموبايل أو الاسم…" />
            </form>
            <span className={`live-dot ${live ? 'is-live' : ''}`} title={live ? 'متصل لحظيًا' : 'بيحاول يتصل…'}>{live ? 'مباشر' : 'غير متصل'}</span>
            <div className="row gap-sm" style={{ marginInlineStart: 'auto' }}>
              <Link to="/" className="icon-btn" aria-label="الموقع" target="_blank"><Icon name="home" /></Link>
              <Link to="/admin/notifications" className="icon-btn" aria-label={`الإشعارات (${unread})`}>
                <Icon name="bell" />{unread > 0 && <span className="count">{unread > 99 ? '99+' : unread}</span>}
              </Link>
            </div>
          </header>
          <div className="admin-content">
            <Outlet />
          </div>
        </div>
        <Toast />
      </div>
    </AdminCtx.Provider>
  );
}

export function PageHead({ title, sub, children }) {
  return (
    <div className="admin-head">
      <div>
        <h1 className="h1">{title}</h1>
        {sub && <p className="muted body-s">{sub}</p>}
      </div>
      {children && <div className="row gap-sm wrap">{children}</div>}
    </div>
  );
}
