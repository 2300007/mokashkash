import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import { Toast, Toggle } from '../../components/ui.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { DEMO_NOTIFICATIONS, DEMO_ORDERS, DEMO_REVIEWS } from '../../data/demo.js';

export const ADMIN_NAV = [
  { group: 'التشغيل', items: [
    { to: '/admin', label: 'نظرة عامة', icon: 'chart', end: true },
    { to: '/admin/orders', label: 'الطلبات', icon: 'receipt', badge: () => DEMO_ORDERS.filter((o) => o.status === 'pending').length },
    { to: '/admin/kitchen', label: 'شاشة المطبخ', icon: 'chef' },
    { to: '/admin/delivery', label: 'التوصيل', icon: 'bike' },
  ] },
  { group: 'المنيو', items: [
    { to: '/admin/products', label: 'المنتجات', icon: 'package' },
    { to: '/admin/categories', label: 'الأقسام', icon: 'grid' },
    { to: '/admin/inventory', label: 'المخزون', icon: 'box' },
    { to: '/admin/offers', label: 'العروض والخصومات', icon: 'tag' },
  ] },
  { group: 'العملاء', items: [
    { to: '/admin/customers', label: 'العملاء والولاء', icon: 'users' },
    { to: '/admin/reviews', label: 'التقييمات', icon: 'star', badge: () => DEMO_REVIEWS.filter((r) => r.status === 'pending').length },
  ] },
  { group: 'الإدارة', items: [
    { to: '/admin/reports', label: 'التقارير', icon: 'trending' },
    { to: '/admin/cms', label: 'محتوى الموقع', icon: 'image' },
    { to: '/admin/staff', label: 'الموظفين والصلاحيات', icon: 'shield' },
    { to: '/admin/notifications', label: 'الإشعارات', icon: 'bell' },
    { to: '/admin/logs', label: 'سجل النشاط', icon: 'activity' },
    { to: '/admin/settings', label: 'الإعدادات', icon: 'settings' },
  ] },
];

export default function AdminLayout() {
  const { orderingOpen, setOrderingOpen, showToast } = useStore();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const unread = DEMO_NOTIFICATIONS.filter((n) => n.unread).length;
  const isKds = pathname.startsWith('/admin/kitchen');

  return (
    <div className={`admin ${isKds ? 'admin--kds' : ''}`}>
      <aside className={`admin-side ${open ? 'is-open' : ''}`} aria-label="قائمة لوحة التحكم">
        <div className="admin-side__brand">
          <img src={`${import.meta.env.BASE_URL}images/logo.png`} alt="" width="44" height="40" />
          <div><strong>مكشكش</strong><span>لوحة التحكم</span></div>
        </div>
        <nav className="admin-side__nav">
          {ADMIN_NAV.map((g) => (
            <div key={g.group} className="admin-side__group">
              <span className="admin-side__label">{g.group}</span>
              {g.items.map((i) => {
                const b = i.badge?.();
                return (
                  <NavLink key={i.to} to={i.to} end={i.end} className="admin-side__link" onClick={() => setOpen(false)}>
                    <Icon name={i.icon} size={20} />
                    <span className="grow">{i.label}</span>
                    {b ? <span className="admin-side__badge">{b}</span> : null}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="admin-side__foot">
          <div className="admin-side__accept">
            <div className="grow"><strong>استقبال الطلبات</strong><span>{orderingOpen ? 'شغّال · اضغط للإيقاف المؤقت' : 'متوقف مؤقتًا'}</span></div>
            <Toggle checked={orderingOpen} onChange={(v) => { setOrderingOpen(v); showToast(v ? 'استقبال الطلبات اشتغل' : 'الطلب أونلاين اتوقف مؤقتًا'); }} label="استقبال الطلبات" />
          </div>
          <div className="row gap-md admin-side__user">
            <span className="avatar avatar--sm">م</span>
            <div className="grow"><strong>محمود</strong><span>Super Admin</span></div>
            <Link to="/" className="icon-btn icon-btn--dark" aria-label="الموقع"><Icon name="home" size={18} /></Link>
          </div>
        </div>
      </aside>
      {open && <button type="button" className="admin-scrim" aria-label="اقفل القائمة" onClick={() => setOpen(false)} />}

      <div className="admin-main">
        <header className="admin-top">
          <button type="button" className="icon-btn admin-burger" onClick={() => setOpen(true)} aria-label="افتح القائمة"><Icon name="menu" /></button>
          <label className="admin-search">
            <Icon name="search" size={18} />
            <span className="sr-only">بحث</span>
            <input placeholder="دوّر برقم الطلب أو الموبايل…" />
          </label>
          <span className="demo-tag hide-mobile">بيانات تجريبية</span>
          <div className="row gap-sm" style={{ marginInlineStart: 'auto' }}>
            <Link to="/admin/notifications" className="icon-btn" aria-label={`الإشعارات (${unread})`}>
              <Icon name="bell" />{unread > 0 && <span className="count">{unread}</span>}
            </Link>
          </div>
        </header>
        <div className="admin-content">
          <Outlet />
        </div>
      </div>
      <Toast />
    </div>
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
