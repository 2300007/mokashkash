import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, post } from '../lib/api.js';

// حالة الموقع: المنيو والإعدادات (من السيرفر) + السلة + طلباتي + الإشعارات الصغيرة
// السلة بتتحفظ في المتصفح، لكن الأسعار النهائية والطلب بيتحسبوا ويتسجلوا في السيرفر.

const StoreContext = createContext(null);
const CART_KEY = 'mk_cart_v2';
const MY_ORDERS_KEY = 'mk_my_orders_v1';

const load = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
const lineKey = (l) => [l.productId, l.sizeId, ...(l.options || []).map((o) => o.id).sort(), l.note || ''].join('|');
const toApiLines = (cart) => cart.map((l) => ({ productId: l.productId, sizeId: l.sizeId, qty: l.qty, options: (l.options || []).map((o) => o.id), note: l.note || undefined }));

export function StoreProvider({ children }) {
  /* ---------- المنيو والإعدادات ---------- */
  const [boot, setBoot] = useState(null);
  const [bootError, setBootError] = useState(null);
  const loadBoot = useCallback(async () => {
    try { setBoot(await api('/bootstrap')); setBootError(null); } catch (e) { setBootError(e); }
  }, []);
  useEffect(() => {
    loadBoot();
    const onFocus = () => document.visibilityState === 'visible' && loadBoot();
    document.addEventListener('visibilitychange', onFocus);
    const t = setInterval(loadBoot, 5 * 60_000);
    return () => { document.removeEventListener('visibilitychange', onFocus); clearInterval(t); };
  }, [loadBoot]);

  const catalog = useMemo(() => {
    const products = boot?.products || [];
    const byId = new Map(products.map((p) => [p.id, p]));
    return {
      categories: boot?.categories || [],
      products,
      optionGroups: boot?.optionGroups || {},
      getProduct: (id) => byId.get(id),
      byCategory: (cat) => products.filter((p) => p.cat === cat),
      bestSellers: products.filter((p) => p.badge === 'best'),
    };
  }, [boot]);

  /* ---------- Toast ---------- */
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const showToast = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2800);
  }, []);

  /* ---------- السلة ---------- */
  const [cart, setCart] = useState(() => load(CART_KEY, []));
  useEffect(() => localStorage.setItem(CART_KEY, JSON.stringify(cart)), [cart]);

  // لو صنف اتشال أو خلص أو سعره اتغير → نحدّث السلة
  useEffect(() => {
    if (!boot) return;
    setCart((prev) => {
      let changed = false;
      const next = prev.flatMap((l) => {
        const p = catalog.getProduct(l.productId);
        const size = p?.sizes.find((s) => s.id === l.sizeId);
        if (!p || p.soldOut || !size) { changed = true; return []; }
        if (size.price !== l.unitPrice || p.image !== l.image) { changed = true; return [{ ...l, unitPrice: size.price, image: p.image }]; }
        return [l];
      });
      if (changed && next.length < prev.length) setTimeout(() => showToast('فيه صنف في السلة مبقاش متاح واتشال'), 0);
      return changed ? next : prev;
    });
  }, [boot, catalog, showToast]);

  const addToCart = useCallback((line) => {
    const key = lineKey(line);
    setCart((prev) => {
      const found = prev.find((l) => l.key === key);
      if (found) return prev.map((l) => (l.key === key ? { ...l, qty: Math.min(50, l.qty + line.qty) } : l));
      return [...prev, { ...line, key }];
    });
    showToast(`اتضاف ${line.name} للسلة`);
  }, [showToast]);
  const updateQty = useCallback((key, qty) => {
    setCart((prev) => (qty <= 0 ? prev.filter((l) => l.key !== key) : prev.map((l) => (l.key === key ? { ...l, qty: Math.min(50, qty) } : l))));
  }, []);
  const removeLine = useCallback((key) => setCart((prev) => prev.filter((l) => l.key !== key)), []);
  const clearCart = useCallback(() => setCart([]), []);

  /* ---------- الكوبون (السيرفر بيحسب الخصم) ---------- */
  const [coupon, setCoupon] = useState(null); // { code, discount, description }
  const applyCoupon = useCallback(async (code) => {
    const c = await post('/coupons/check', { code, lines: toApiLines(cart) });
    setCoupon(c);
    return c;
  }, [cart]);
  const cartSig = JSON.stringify(toApiLines(cart));
  useEffect(() => {
    if (!coupon) return undefined;
    if (!cart.length) { setCoupon(null); return undefined; }
    const t = setTimeout(() => {
      post('/coupons/check', { code: coupon.code, lines: toApiLines(cart) })
        .then((c) => setCoupon(c))
        .catch((e) => { setCoupon(null); showToast(`اتشال الكوبون: ${e.message}`); });
    }, 400);
    return () => clearTimeout(t);
  }, [cartSig]); // eslint-disable-line react-hooks/exhaustive-deps

  const totals = useMemo(() => {
    const count = cart.reduce((s, l) => s + l.qty, 0);
    const subtotal = cart.reduce((s, l) => s + lineTotal(l), 0);
    return { count, subtotal, discount: coupon ? Math.min(coupon.discount, subtotal) : 0 };
  }, [cart, coupon]);

  /* ---------- الطلبات ---------- */
  const [myOrders, setMyOrders] = useState(() => load(MY_ORDERS_KEY, []));
  useEffect(() => localStorage.setItem(MY_ORDERS_KEY, JSON.stringify(myOrders.slice(0, 30))), [myOrders]);
  const rememberOrder = useCallback((token) => setMyOrders((prev) => [token, ...prev.filter((t) => t !== token)]), []);

  const placeOrder = useCallback(async (details) => {
    const order = await post('/orders', { ...details, lines: toApiLines(cart), couponCode: coupon?.code });
    rememberOrder(order.token);
    setCart([]);
    setCoupon(null);
    return order;
  }, [cart, coupon, rememberOrder]);

  const value = {
    ready: !!boot, bootError, reloadBoot: loadBoot,
    restaurant: boot?.restaurant || {}, ordering: boot?.ordering || { open: false }, payments: boot?.payments || {},
    home: boot?.home || {}, zones: boot?.zones || [], coupons: boot?.coupons || [],
    orderingOpen: !!boot?.ordering?.open,
    ...catalog,
    cart, addToCart, updateQty, removeLine, clearCart, totals,
    coupon, applyCoupon, removeCoupon: () => setCoupon(null),
    myOrders, lastOrderToken: myOrders[0] || null, rememberOrder, placeOrder,
    toast, showToast,
  };
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export const useStore = () => {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>');
  return ctx;
};

export const lineTotal = (l) => l.qty * (l.unitPrice + (l.options || []).reduce((a, o) => a + o.price, 0));
