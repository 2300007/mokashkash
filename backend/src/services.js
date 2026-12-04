import { randomBytes, randomInt } from 'node:crypto';
import { config } from './config.js';
import { all, get, getSetting, nowIso, run, tx } from './db.js';

/* ============================ Errors ============================ */
export class HttpError extends Error {
  constructor(status, message, details) { super(message); this.status = status; this.details = details; }
}
export const bad = (msg, details) => new HttpError(400, msg, details);

/* ============================ Live events (SSE) ============================ */
const staffClients = new Set();
export function addStaffClient(res) { staffClients.add(res); res.on('close', () => staffClients.delete(res)); }
export function broadcast(type, data) {
  const msg = `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of staffClients) res.write(msg);
}
setInterval(() => { for (const res of staffClients) res.write(': ping\n\n'); }, 25_000).unref();

/* ============================ Logs & notifications ============================ */
export function logActivity(user, action, module) {
  run('INSERT INTO activity_logs (user_id, user_name, role, action, module) VALUES (?, ?, ?, ?, ?)', user?.id ?? null, user?.name ?? 'النظام', user?.role ?? 'system', action, module);
}
export function notify(type, title, body, link) {
  const r = run('INSERT INTO notifications (type, title, body, link) VALUES (?, ?, ?, ?)', type, title, body ?? null, link ?? null);
  broadcast('notification', { id: Number(r.lastInsertRowid), type, title, body, link });
}

/* ============================ Time (Cairo) ============================ */
const cairoParts = (d = new Date()) => Object.fromEntries(
  new Intl.DateTimeFormat('en-GB', { timeZone: config.timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(d).filter((p) => p.type !== 'literal').map((p) => [p.type, p.value]),
);
export const cairoDate = (d) => { const p = cairoParts(d); return `${p.year}-${p.month}-${p.day}`; };
export const cairoHour = (d) => Number(cairoParts(d).hour);
export const cairoMinutes = (d) => { const p = cairoParts(d); return Number(p.hour) * 60 + Number(p.minute); };

/** هل المطعم فاتح دلوقتي حسب المواعيد (لو متحددة) */
export function isWithinHours(hours, d = new Date()) {
  if (!hours?.open || !hours?.close) return true;
  const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + (m || 0); };
  const now = cairoMinutes(d);
  const o = toMin(hours.open);
  const c = toMin(hours.close);
  return o <= c ? now >= o && now < c : now >= o || now < c; // بيعدّي نص الليل
}

export function orderingStatus() {
  const ordering = getSetting('ordering', {});
  if (!ordering.open) return { open: false, reason: 'الطلب أونلاين متوقف مؤقتًا' };
  if (!isWithinHours(ordering.hours)) return { open: false, reason: `المطعم مقفول دلوقتي — مواعيدنا ${ordering.hoursText || `${ordering.hours.open} – ${ordering.hours.close}`}` };
  return { open: true };
}

/* ============================ Catalog ============================ */
export function loadCatalog({ includeHidden = false } = {}) {
  const categories = all(`SELECT id, name, icon, image, sort, visible, compact FROM categories ${includeHidden ? '' : 'WHERE visible = 1'} ORDER BY sort`);
  const sizes = all('SELECT product_id, code, label, price FROM product_sizes ORDER BY product_id, sort');
  const sizeMap = new Map();
  for (const s of sizes) {
    if (!sizeMap.has(s.product_id)) sizeMap.set(s.product_id, []);
    sizeMap.get(s.product_id).push({ id: s.code, label: s.label, price: s.price });
  }
  const visibleCats = new Set(categories.map((c) => c.id));
  const products = all(`SELECT * FROM products WHERE archived = 0 ORDER BY sort`)
    .filter((p) => includeHidden || visibleCats.has(p.category_id))
    .map((p) => ({
      id: p.id, cat: p.category_id, name: p.name, nameEn: p.name_en, desc: p.description, image: p.image,
      badge: p.badge, options: p.option_set, soldOut: !p.available, sort: p.sort, sizes: sizeMap.get(p.id) || [],
    }))
    .filter((p) => p.sizes.length);

  const groups = all('SELECT key, label, multi FROM option_groups ORDER BY sort');
  const items = all(`SELECT oi.group_key, oi.product_id, oi.label, p.available,
      (SELECT price FROM product_sizes s WHERE s.product_id = oi.product_id ORDER BY sort LIMIT 1) AS price
    FROM option_items oi JOIN products p ON p.id = oi.product_id AND p.archived = 0 ORDER BY oi.sort`);
  const optionGroups = Object.fromEntries(groups.map((g) => [g.key, {
    label: g.label,
    multi: !!g.multi,
    items: items.filter((i) => i.group_key === g.key && (includeHidden || i.available)).map((i) => ({ id: i.product_id, label: i.label, price: i.price, available: !!i.available })),
  }]));
  return { categories: categories.map((c) => ({ ...c, visible: !!c.visible, compact: !!c.compact })), products, optionGroups };
}

// الخيارات المسموحة حسب نوع المنتج
export const OPTION_SETS = { sandwich: ['extras', 'sauces', 'drinks'], meal: ['extras', 'sauces', 'drinks'], side: [] };

/* ============================ Coupons ============================ */
export function evaluateCoupon(code, subtotal) {
  if (!code) return { discount: 0, coupon: null };
  const c = get('SELECT * FROM coupons WHERE code = ? COLLATE NOCASE', String(code).trim().toUpperCase());
  const now = nowIso();
  if (!c || !c.active) throw bad('الكود ده مش صالح');
  if (c.starts_at && c.starts_at > now) throw bad('الكود ده لسه ما بدأش');
  if (c.ends_at && c.ends_at < now) throw bad('الكود ده انتهى');
  if (c.usage_limit && c.used >= c.usage_limit) throw bad('الكود ده خلص عدد مرات استخدامه');
  if (subtotal < c.min_order) throw bad(`الكود ده للطلبات فوق ${c.min_order} ج.م`);
  let discount = c.type === 'percent' ? Math.round((subtotal * c.value) / 100) : c.value;
  if (c.max_discount) discount = Math.min(discount, c.max_discount);
  discount = Math.min(discount, subtotal);
  return { discount, coupon: c };
}

/* ============================ Pricing (السيرفر هو اللي بيحسب) ============================ */
export function priceCart(lines) {
  if (!Array.isArray(lines) || !lines.length) throw bad('السلة فاضية');
  if (lines.length > 40) throw bad('عدد الأصناف كبير جدًا');
  const { products, optionGroups } = loadCatalog();
  const byId = new Map(products.map((p) => [p.id, p]));
  const out = [];
  const problems = [];
  for (const l of lines) {
    const p = byId.get(String(l.productId));
    if (!p) { problems.push({ productId: l.productId, error: 'الصنف ده مش موجود في المنيو دلوقتي' }); continue; }
    if (p.soldOut) { problems.push({ productId: p.id, error: `${p.name} خلص النهارده` }); continue; }
    const size = p.sizes.find((s) => s.id === l.sizeId) || (p.sizes.length === 1 ? p.sizes[0] : null);
    if (!size) { problems.push({ productId: p.id, error: `اختار مقاس ${p.name}` }); continue; }
    const qty = Number.parseInt(l.qty, 10);
    if (!(qty >= 1 && qty <= 50)) throw bad('الكمية لازم تكون من 1 لـ 50');

    const allowed = OPTION_SETS[p.options] || [];
    const opts = [];
    const chosenIds = Array.isArray(l.options) ? l.options.map((o) => (typeof o === 'string' ? o : o?.id)).filter(Boolean) : [];
    for (const g of allowed) {
      const grp = optionGroups[g];
      const picked = grp.items.filter((i) => chosenIds.includes(i.id));
      if (!grp.multi && picked.length > 1) throw bad(`اختار ${grp.label} واحد بس`);
      picked.forEach((i) => opts.push({ id: i.id, group: g, label: i.label, price: i.price }));
    }
    const unknown = chosenIds.filter((id) => !opts.some((o) => o.id === id));
    if (unknown.length) problems.push({ productId: p.id, error: `فيه إضافة مش متاحة مع ${p.name} — شيلها وجرّب تاني` });

    const note = l.note ? String(l.note).trim().slice(0, 140) : null;
    const unit = size.price + opts.reduce((a, o) => a + o.price, 0);
    out.push({
      productId: p.id, name: p.name, image: p.image, sizeId: size.id,
      sizeLabel: p.sizes.length > 1 ? size.label : '', unitPrice: size.price, options: opts, qty, note, lineTotal: unit * qty,
    });
  }
  if (problems.length) throw new HttpError(409, problems[0].error, { problems });
  return { lines: out, subtotal: out.reduce((a, l) => a + l.lineTotal, 0) };
}

/* ============================ Orders ============================ */
export const PHONE_RE = /^01[0125][0-9]{8}$/;
export const normPhone = (p) => String(p || '').replace(/[\s-]/g, '').replace(/^\+?20(?=1)/, '0')
  .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const clean = (v, max) => (v == null ? null : String(v).trim().slice(0, max) || null);

export function createOrder(body) {
  const status = orderingStatus();
  if (!status.open) throw new HttpError(423, status.reason);

  const name = clean(body.name, 60);
  const phone = normPhone(body.phone);
  const type = body.type === 'pickup' ? 'pickup' : 'delivery';
  if (!name || name.length < 2) throw bad('اكتب اسمك', { field: 'name' });
  if (!PHONE_RE.test(phone)) throw bad('رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 010 / 011 / 012 / 015', { field: 'phone' });

  const payments = getSetting('payments', {});
  const payment = body.payment || 'cash';
  if (!payments[payment]?.enabled) throw bad('طريقة الدفع دي مش متاحة دلوقتي');

  const blocked = get('SELECT blocked FROM customers WHERE phone = ?', phone);
  if (blocked?.blocked) throw new HttpError(403, 'مش قادرين نستقبل طلبات من الرقم ده أونلاين — كلّمنا على التليفون');

  let zone = null;
  if (type === 'delivery') {
    zone = get('SELECT * FROM delivery_zones WHERE id = ? AND active = 1', Number(body.zoneId));
    if (!zone) throw bad('اختار منطقة التوصيل', { field: 'area' });
    if (!clean(body.address, 200) || String(body.address).trim().length < 6) throw bad('العنوان مطلوب عشان نوصلك', { field: 'address' });
  }

  const priced = priceCart(body.lines);
  const ordering = getSetting('ordering', {});
  if (ordering.minOrder && priced.subtotal < ordering.minOrder) throw bad(`الحد الأدنى للطلب ${ordering.minOrder} ج.م`);
  const { discount, coupon } = evaluateCoupon(body.couponCode, priced.subtotal);
  const deliveryFee = zone ? zone.fee : 0;
  const total = priced.subtotal - discount + deliveryFee;
  const [etaMin, etaMax] = zone ? [zone.eta_min, zone.eta_max] : (ordering.pickupEta || [15, 25]);
  const token = randomBytes(18).toString('base64url');
  const pin = type === 'delivery' ? String(randomInt(1000, 10000)) : null;
  const now = nowIso();

  const order = tx(() => {
    run(`INSERT INTO customers (phone, name, first_order_at, last_order_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(phone) DO UPDATE SET name = excluded.name, last_order_at = excluded.last_order_at`, phone, name, now, now);
    const customer = get('SELECT id FROM customers WHERE phone = ?', phone);
    const r = run(`INSERT INTO orders (track_token, customer_id, name, phone, type, zone_id, area, address, landmark, notes, payment,
        subtotal, discount, delivery_fee, total, coupon_code, delivery_pin, eta_min, eta_max, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      token, customer.id, name, phone, type, zone?.id ?? null, zone?.name ?? null,
      type === 'delivery' ? clean(body.address, 200) : null, type === 'delivery' ? clean(body.landmark, 120) : null,
      clean(body.notes, 300), payment, priced.subtotal, discount, deliveryFee, total, coupon?.code ?? null, pin, etaMin, etaMax, now, now);
    const id = Number(r.lastInsertRowid);
    const code = `MK-${1000 + id}`;
    run('UPDATE orders SET code = ? WHERE id = ?', code, id);
    for (const l of priced.lines) {
      run('INSERT INTO order_items (order_id, product_id, name, size_label, unit_price, qty, options, note, line_total) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        id, l.productId, l.name, l.sizeLabel || null, l.unitPrice, l.qty, JSON.stringify(l.options), l.note, l.lineTotal);
    }
    run('INSERT INTO order_events (order_id, status, by_name, at) VALUES (?, ?, ?, ?)', id, 'pending', 'العميل', now);
    if (coupon) run('UPDATE coupons SET used = used + 1 WHERE code = ?', coupon.code);
    return getOrder(id);
  });

  notify('order', `طلب جديد #${order.code}`, `${order.name} · ${type === 'delivery' ? 'توصيل' : 'استلام'} · ${order.total} ج.م`, `/admin/orders?id=${order.id}`);
  broadcast('order', { ...staffOrder(order), isNew: true });
  return order;
}

export function getOrder(id) {
  const o = get('SELECT * FROM orders WHERE id = ?', id);
  if (!o) return null;
  o.items = all('SELECT * FROM order_items WHERE order_id = ? ORDER BY id', id).map((i) => ({ ...i, options: JSON.parse(i.options) }));
  o.events = all('SELECT status, by_name, at FROM order_events WHERE order_id = ? ORDER BY id', id);
  o.driver = o.driver_id ? get('SELECT id, name, phone FROM drivers WHERE id = ?', o.driver_id) : null;
  o.review = get('SELECT id, restaurant, delivery, status FROM reviews WHERE order_id = ?', id) || null;
  return o;
}

/** النسخة اللي بتظهر للعميل (من غير ملاحظات داخلية) */
export function publicOrder(o) {
  const ordering = getSetting('ordering', {});
  return {
    code: o.code, token: o.track_token, status: o.status, type: o.type, name: o.name,
    phone: o.phone.replace(/^(\d{3})\d{5}(\d{3})$/, '$1•••••$2'),
    area: o.area, address: o.address, landmark: o.landmark, notes: o.notes, payment: o.payment,
    subtotal: o.subtotal, discount: o.discount, deliveryFee: o.delivery_fee, total: o.total, couponCode: o.coupon_code,
    deliveryPin: o.delivery_pin, etaMin: o.eta_min, etaMax: o.eta_max, cancelReason: o.cancel_reason,
    createdAt: o.created_at, updatedAt: o.updated_at,
    items: o.items.map((i) => ({ productId: i.product_id, name: i.name, sizeLabel: i.size_label, unitPrice: i.unit_price, qty: i.qty, options: i.options, note: i.note, lineTotal: i.line_total })),
    events: o.events.map((e) => ({ status: e.status, at: e.at })),
    driver: o.driver && o.status === 'out' ? { name: o.driver.name, phone: o.driver.phone } : null,
    canCancel: !!ordering.allowCustomerCancel && ['pending', 'confirmed'].includes(o.status),
    reviewed: !!o.review,
  };
}

export function staffOrder(o) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(o.created_at).getTime()) / 60000));
  return { ...o, minutesAgo: mins, late: !['delivered', 'cancelled'].includes(o.status) && mins > (o.eta_max || 50) };
}

/* ============================ Status flow ============================ */
export const FLOW = {
  delivery: ['pending', 'confirmed', 'preparing', 'ready', 'out', 'delivered'],
  pickup: ['pending', 'confirmed', 'preparing', 'ready', 'delivered'],
};
export const STATUS_LABELS = {
  pending: 'قيد الانتظار', confirmed: 'مؤكد', preparing: 'جاري التحضير', ready: 'جاهز', out: 'في الطريق', delivered: 'تم التسليم', cancelled: 'ملغي',
};

export function setOrderStatus(id, next, user, { reason } = {}) {
  const o = get('SELECT * FROM orders WHERE id = ?', id);
  if (!o) throw new HttpError(404, 'الطلب مش موجود');
  if (['delivered', 'cancelled'].includes(o.status)) throw new HttpError(409, `الطلب ${STATUS_LABELS[o.status]} خلاص`);
  if (next === 'cancelled') {
    if (!reason || String(reason).trim().length < 3) throw bad('اكتب سبب الإلغاء');
  } else {
    const flow = FLOW[o.type];
    const from = flow.indexOf(o.status);
    const to = flow.indexOf(next);
    if (to === -1 || to !== from + 1) throw new HttpError(409, `مينفعش تنقل الطلب من "${STATUS_LABELS[o.status]}" لـ "${STATUS_LABELS[next] || next}"`);
  }
  const now = nowIso();
  tx(() => {
    run('UPDATE orders SET status = ?, updated_at = ?, cancel_reason = COALESCE(?, cancel_reason), cancelled_by = CASE WHEN ? = \'cancelled\' THEN ? ELSE cancelled_by END WHERE id = ?',
      next, now, next === 'cancelled' ? String(reason).trim().slice(0, 200) : null, next, user?.name || 'العميل', id);
    run('INSERT INTO order_events (order_id, status, by_name, at) VALUES (?, ?, ?, ?)', id, next, user?.name || 'العميل', now);
    if (next === 'delivered') {
      run('UPDATE customers SET orders_count = orders_count + 1, total_spent = total_spent + ? WHERE id = ?', o.total, o.customer_id);
    }
    if (next === 'cancelled' && o.coupon_code) run('UPDATE coupons SET used = MAX(0, used - 1) WHERE code = ?', o.coupon_code);
  });
  const updated = getOrder(id);
  if (user) logActivity(user, next === 'cancelled' ? `ألغى الطلب #${o.code} (${reason})` : `غيّر حالة #${o.code} إلى "${STATUS_LABELS[next]}"`, 'orders');
  if (next === 'cancelled') notify('cancel', `طلب اتلغى #${o.code}`, `السبب: ${reason}${user ? '' : ' (من العميل)'}`, `/admin/orders?id=${id}`);
  if (next === 'delivered') notify('delivered', `الطلب #${o.code} اتسلّم`, updated.driver ? `المندوب ${updated.driver.name}` : null, `/admin/orders?id=${id}`);
  broadcast('order', staffOrder(updated));
  return updated;
}
