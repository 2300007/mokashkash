import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { SETTINGS } from '../data/restaurant.js';

// حالة الموقع: السلة + آخر طلب + الإشعارات الصغيرة (Toast) + إعدادات تجريبية
// ملاحظة: مفيش باك إند — كل حاجة محفوظة في المتصفح (localStorage) للعرض بس.

const StoreContext = createContext(null);
const CART_KEY = 'mk_cart_v1';
const ORDER_KEY = 'mk_last_order_v1';

const load = (key, fallback) => {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v ?? fallback;
  } catch {
    return fallback;
  }
};

export function StoreProvider({ children }) {
  const [cart, setCart] = useState(() => load(CART_KEY, []));
  const [lastOrder, setLastOrder] = useState(() => load(ORDER_KEY, null));
  const [toast, setToast] = useState(null);
  const [orderingOpen, setOrderingOpen] = useState(SETTINGS.orderingOpen);
  const [coupon, setCoupon] = useState(null);

  useEffect(() => localStorage.setItem(CART_KEY, JSON.stringify(cart)), [cart]);
  useEffect(() => localStorage.setItem(ORDER_KEY, JSON.stringify(lastOrder)), [lastOrder]);

  const showToast = useCallback((msg) => {
    setToast(msg);
    window.clearTimeout(showToast._t);
    showToast._t = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // line = { productId, name, image, sizeId, sizeLabel, unitPrice, qty, options: [{label, price}], note }
  const addToCart = useCallback((line) => {
    const key = [line.productId, line.sizeId, ...(line.options || []).map((o) => o.id), line.note || ''].join('|');
    setCart((prev) => {
      const found = prev.find((l) => l.key === key);
      if (found) return prev.map((l) => (l.key === key ? { ...l, qty: l.qty + line.qty } : l));
      return [...prev, { ...line, key }];
    });
    showToast(`اتضاف ${line.name} للسلة`);
  }, [showToast]);

  const updateQty = useCallback((key, qty) => {
    setCart((prev) => (qty <= 0 ? prev.filter((l) => l.key !== key) : prev.map((l) => (l.key === key ? { ...l, qty } : l))));
  }, []);
  const removeLine = useCallback((key) => setCart((prev) => prev.filter((l) => l.key !== key)), []);
  const clearCart = useCallback(() => setCart([]), []);

  const totals = useMemo(() => {
    const count = cart.reduce((s, l) => s + l.qty, 0);
    const subtotal = cart.reduce((s, l) => s + l.qty * (l.unitPrice + (l.options || []).reduce((a, o) => a + o.price, 0)), 0);
    let discount = 0;
    if (coupon && subtotal >= coupon.min) discount = coupon.type === 'percent' ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
    return { count, subtotal, discount };
  }, [cart, coupon]);

  const placeOrder = useCallback((details) => {
    const deliveryFee = details.mode === 'delivery' ? SETTINGS.deliveryFee : 0;
    const order = {
      id: 'MK-2048', // رقم تجريبي ثابت (نفس رقم التصميم) — الرقم الحقيقي بيتولد من الباك إند
      createdAt: new Date().toISOString(),
      lines: cart,
      subtotal: totals.subtotal,
      discount: totals.discount,
      deliveryFee,
      total: totals.subtotal - totals.discount + deliveryFee,
      status: 'pending',
      ...details,
    };
    setLastOrder(order);
    setCart([]);
    setCoupon(null);
    return order;
  }, [cart, totals]);

  const value = {
    cart, addToCart, updateQty, removeLine, clearCart, totals,
    coupon, setCoupon,
    lastOrder, placeOrder,
    toast, showToast,
    orderingOpen, setOrderingOpen,
  };
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export const useStore = () => {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>');
  return ctx;
};

export const lineTotal = (l) => l.qty * (l.unitPrice + (l.options || []).reduce((a, o) => a + o.price, 0));
