import { Router } from 'express';
import { rateLimit } from '../auth.js';
import { all, get, getSetting, run } from '../db.js';
import {
  HttpError, PHONE_RE, bad, createOrder, evaluateCoupon, getOrder, loadCatalog, normPhone, notify,
  orderingStatus, priceCart, publicOrder, setOrderStatus,
} from '../services.js';

const r = Router();

const publicCoupons = () => all(`SELECT code, type, value, min_order AS minOrder, max_discount AS maxDiscount, ends_at AS endsAt, description
  FROM coupons WHERE active = 1 AND (ends_at IS NULL OR ends_at > strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  AND (starts_at IS NULL OR starts_at <= strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  AND (usage_limit IS NULL OR used < usage_limit) ORDER BY created_at DESC`);

/* كل اللي الموقع محتاجه في طلب واحد */
r.get('/bootstrap', (req, res) => {
  const ordering = getSetting('ordering', {});
  res.json({
    restaurant: getSetting('restaurant'),
    ordering: { ...orderingStatus(), hoursText: ordering.hoursText || '', minOrder: ordering.minOrder || 0, pickupEta: ordering.pickupEta },
    payments: getSetting('payments'),
    home: getSetting('home'),
    zones: all('SELECT id, name, fee, eta_min AS etaMin, eta_max AS etaMax FROM delivery_zones WHERE active = 1 ORDER BY sort, name'),
    coupons: publicCoupons(),
    ...loadCatalog(),
  });
});

/* التحقق من الكوبون (بيحسب على أسعار السيرفر) */
r.post('/coupons/check', rateLimit({ windowMs: 60_000, max: 20 }), (req, res) => {
  const { subtotal } = priceCart(req.body?.lines);
  const { discount, coupon } = evaluateCoupon(req.body?.code, subtotal);
  res.json({ code: coupon.code, discount, type: coupon.type, value: coupon.value, minOrder: coupon.min_order, description: coupon.description });
});

/* حساب السلة (للتأكد إن الأسعار والإتاحة لسه زي ما هي) */
r.post('/cart/price', (req, res) => res.json(priceCart(req.body?.lines)));

/* إنشاء طلب — من غير حساب */
r.post('/orders', rateLimit({ windowMs: 10 * 60_000, max: 8, message: 'طلبات كتير من نفس الجهاز — استنى شوية أو كلّمنا' }), (req, res) => {
  const order = createOrder(req.body || {});
  res.status(201).json(publicOrder(order));
});

/* طلباتي (الطلبات اللي اتعملت من الجهاز ده) */
r.post('/orders/mine', (req, res) => {
  const tokens = Array.isArray(req.body?.tokens) ? req.body.tokens.slice(0, 30).map(String) : [];
  if (!tokens.length) return res.json([]);
  const rows = all(`SELECT id FROM orders WHERE track_token IN (${tokens.map(() => '?').join(',')}) ORDER BY id DESC`, ...tokens);
  res.json(rows.map((x) => publicOrder(getOrder(x.id))));
});

const byToken = (token) => {
  const row = get('SELECT id FROM orders WHERE track_token = ?', String(token));
  if (!row) throw new HttpError(404, 'الطلب ده مش موجود');
  return getOrder(row.id);
};

r.get('/track/:token', (req, res) => res.json(publicOrder(byToken(req.params.token))));

/* تتبع برقم الطلب + الموبايل (لو الطلب اتعمل من جهاز تاني) */
r.post('/track/lookup', rateLimit({ windowMs: 10 * 60_000, max: 15 }), (req, res) => {
  const code = String(req.body?.code || '').trim().toUpperCase().replace(/^#/, '');
  const phone = normPhone(req.body?.phone);
  const full = /^\d+$/.test(code) ? `MK-${code}` : code;
  const row = get('SELECT track_token FROM orders WHERE code = ? AND phone = ?', full, phone);
  if (!row) throw new HttpError(404, 'مفيش طلب بالرقم ده والموبايل ده');
  res.json({ token: row.track_token });
});

r.post('/track/:token/cancel', (req, res) => {
  const o = byToken(req.params.token);
  if (!getSetting('ordering', {}).allowCustomerCancel || !['pending', 'confirmed'].includes(o.status)) {
    throw new HttpError(409, 'مينفعش تلغي الطلب دلوقتي — المطبخ بدأ يحضّره. كلّمنا لو محتاج حاجة');
  }
  const updated = setOrderStatus(o.id, 'cancelled', null, { reason: String(req.body?.reason || 'العميل لغى الطلب') });
  res.json(publicOrder(updated));
});

/* تقييم موثّق — لازم الطلب يكون اتسلّم، ومرة واحدة بس */
r.post('/track/:token/review', (req, res) => {
  const o = byToken(req.params.token);
  if (o.status !== 'delivered') throw new HttpError(409, 'تقدر تقيّم الطلب بعد ما يوصلك');
  if (o.review) throw new HttpError(409, 'انت قيّمت الطلب ده قبل كده — شكرًا ليك');
  const star = (v, req1) => {
    const n = Number(v);
    if (!n && !req1) return null;
    if (!Number.isInteger(n) || n < 1 || n > 5) throw bad('التقييم لازم يكون من 1 لـ 5 نجوم');
    return n;
  };
  const restaurant = star(req.body?.restaurant, true);
  const delivery = o.type === 'delivery' ? star(req.body?.delivery, false) : null;
  const names = new Set(o.items.map((i) => i.product_id));
  const products = (Array.isArray(req.body?.products) ? req.body.products : [])
    .filter((p) => names.has(p.productId)).map((p) => ({ productId: p.productId, name: o.items.find((i) => i.product_id === p.productId).name, stars: star(p.stars, false) }))
    .filter((p) => p.stars);
  const text = req.body?.text ? String(req.body.text).trim().slice(0, 300) : null;
  run('INSERT INTO reviews (order_id, restaurant, delivery, products, text) VALUES (?, ?, ?, ?, ?)', o.id, restaurant, delivery, JSON.stringify(products), text);
  notify('review', `تقييم جديد محتاج مراجعة`, `طلب #${o.code} · ${restaurant} نجوم للمطعم${delivery ? ` · ${delivery} للتوصيل` : ''}`, '/admin/reviews');
  res.status(201).json({ ok: true });
});

/* رسائل "تواصل معنا" */
r.post('/contact', rateLimit({ windowMs: 10 * 60_000, max: 5 }), (req, res) => {
  const name = String(req.body?.name || '').trim().slice(0, 60);
  const phone = normPhone(req.body?.phone);
  const message = String(req.body?.message || '').trim().slice(0, 1000);
  if (name.length < 2) throw bad('اكتب اسمك');
  if (!PHONE_RE.test(phone)) throw bad('رقم الموبايل مش صحيح');
  if (message.length < 5) throw bad('اكتب رسالتك');
  run('INSERT INTO contact_messages (name, phone, message) VALUES (?, ?, ?)', name, phone, message);
  notify('message', `رسالة جديدة من ${name}`, message.slice(0, 80), '/admin/customers');
  res.status(201).json({ ok: true });
});

export default r;
