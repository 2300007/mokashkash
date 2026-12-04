import { Router } from 'express';
import multer from 'multer';
import { randomBytes } from 'node:crypto';
import { extname } from 'node:path';
import { config } from '../config.js';
import {
  PERMISSIONS, ROLES, can, hashPassword, issueToken, permissionsFor, rateLimit, requireAuth, validPassword, verifyPassword,
} from '../auth.js';
import { all, allSettings, get, getSetting, nowIso, run, setSetting, tx } from '../db.js';
import {
  FLOW, HttpError, PHONE_RE, STATUS_LABELS, addStaffClient, bad, broadcast, cairoDate, cairoHour, getOrder, loadCatalog,
  logActivity, normPhone, notify, setOrderStatus, staffOrder,
} from '../services.js';

const r = Router();
const userView = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, roleLabel: ROLES[u.role], permissions: permissionsFor(u.role) });
const str = (v, max, { required = false, label = 'الحقل' } = {}) => {
  const s = v == null ? '' : String(v).trim();
  if (required && !s) throw bad(`${label} مطلوب`);
  return s.slice(0, max) || null;
};
const int = (v, { min = 0, max = 1_000_000, label = 'الرقم' } = {}) => {
  const n = Number(v);
  if (!Number.isFinite(n) || n < min || n > max) throw bad(`${label} لازم يكون رقم بين ${min} و ${max}`);
  return Math.round(n);
};

/* ============================ Auth ============================ */
r.post('/auth/login', rateLimit({ windowMs: 15 * 60_000, max: 10, message: 'محاولات دخول كتير — استنى ربع ساعة' }), (req, res) => {
  const email = String(req.body?.email || '').trim();
  const user = get('SELECT * FROM users WHERE email = ?', email);
  if (!user || !verifyPassword(String(req.body?.password || ''), user.password_hash)) throw new HttpError(401, 'الإيميل أو الباسورد غلط');
  if (!user.active) throw new HttpError(403, 'الحساب ده متوقف — كلّم صاحب المطعم');
  logActivity(user, 'سجّل دخول', 'auth');
  res.json({ token: issueToken(user), user: userView(user) });
});

r.use(requireAuth);

r.get('/auth/me', (req, res) => res.json({ user: userView(req.user), setup: getSetting('setup', {}) }));
r.post('/auth/password', (req, res) => {
  const u = get('SELECT * FROM users WHERE id = ?', req.user.id);
  if (!verifyPassword(String(req.body?.current || ''), u.password_hash)) throw bad('الباسورد الحالي غلط');
  if (!validPassword(req.body?.next)) throw bad('الباسورد الجديد لازم يكون 8 حروف على الأقل');
  run('UPDATE users SET password_hash = ?, token_version = token_version + 1 WHERE id = ?', hashPassword(req.body.next), u.id);
  logActivity(req.user, 'غيّر الباسورد بتاعه', 'auth');
  res.json({ token: issueToken(get('SELECT * FROM users WHERE id = ?', u.id)) });
});

/* تحديثات لحظية للوحة التحكم (Server-Sent Events) */
r.get('/stream', (req, res) => {
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
  res.flushHeaders();
  res.write('event: hello\ndata: {}\n\n');
  addStaffClient(res);
});

/* ============================ Dashboard ============================ */
const ordersBetween = (fromDate, toDate) => {
  // نجيب نطاق أوسع بالـ UTC ونفلتر بتاريخ القاهرة
  const from = new Date(`${fromDate}T00:00:00Z`); from.setUTCDate(from.getUTCDate() - 1);
  const to = new Date(`${toDate}T00:00:00Z`); to.setUTCDate(to.getUTCDate() + 2);
  return all('SELECT * FROM orders WHERE created_at >= ? AND created_at < ?', from.toISOString(), to.toISOString())
    .filter((o) => { const d = cairoDate(new Date(o.created_at)); return d >= fromDate && d <= toDate; });
};
const shiftDate = (d, days) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + days); return x.toISOString().slice(0, 10); };
const summarize = (orders) => {
  const valid = orders.filter((o) => o.status !== 'cancelled');
  const sales = valid.reduce((a, o) => a + o.total, 0);
  return { sales, count: valid.length, avg: valid.length ? Math.round(sales / valid.length) : 0, cancelled: orders.length - valid.length, all: orders.length };
};
const topItems = (orderIds, limit = 5) => {
  if (!orderIds.length) return [];
  return all(`SELECT name, SUM(qty) qty, SUM(line_total) revenue FROM order_items WHERE order_id IN (${orderIds.map(() => '?').join(',')})
    GROUP BY name ORDER BY qty DESC LIMIT ?`, ...orderIds, limit);
};
const prepMinutes = (orderIds) => {
  if (!orderIds.length) return null;
  const rows = all(`SELECT order_id, status, at FROM order_events WHERE order_id IN (${orderIds.map(() => '?').join(',')}) AND status IN ('pending','ready')`, ...orderIds);
  const m = new Map();
  rows.forEach((e) => { const x = m.get(e.order_id) || {}; x[e.status] = e.at; m.set(e.order_id, x); });
  const diffs = [...m.values()].filter((x) => x.pending && x.ready).map((x) => (new Date(x.ready) - new Date(x.pending)) / 60000);
  return diffs.length ? Math.round(diffs.reduce((a, b) => a + b, 0) / diffs.length) : null;
};

r.get('/dashboard', can('dashboard'), (req, res) => {
  const today = cairoDate();
  const todays = ordersBetween(today, today);
  const yesterday = ordersBetween(shiftDate(today, -1), shiftDate(today, -1));
  const hours = Array.from({ length: 24 }, (_, h) => ({ hour: h, count: 0 }));
  todays.filter((o) => o.status !== 'cancelled').forEach((o) => { hours[cairoHour(new Date(o.created_at))].count += 1; });
  const validIds = todays.filter((o) => o.status !== 'cancelled').map((o) => o.id);
  res.json({
    today: { ...summarize(todays), prepMinutes: prepMinutes(validIds) },
    yesterday: summarize(yesterday),
    hours,
    topItems: topItems(validIds),
    live: all(`SELECT * FROM orders WHERE status NOT IN ('delivered','cancelled') ORDER BY id DESC LIMIT 12`).map(staffOrder),
    lowStock: all('SELECT * FROM inventory WHERE qty <= min_qty ORDER BY qty / NULLIF(min_qty, 0)'),
    pendingReviews: get("SELECT COUNT(*) n FROM reviews WHERE status = 'pending'").n,
    setup: getSetting('setup', {}),
  });
});

/* ============================ Orders ============================ */
r.get('/orders', can('orders'), (req, res) => {
  const where = [];
  const params = [];
  if (req.query.status) {
    const list = String(req.query.status).split(',').filter((s) => STATUS_LABELS[s]);
    if (list.length) { where.push(`status IN (${list.map(() => '?').join(',')})`); params.push(...list); }
  }
  if (req.query.q) {
    const q = String(req.query.q).trim();
    where.push('(code LIKE ? OR phone LIKE ? OR name LIKE ?)');
    params.push(`%${q}%`, `%${normPhone(q)}%`, `%${q}%`);
  }
  if (req.query.date === 'today') {
    const d = new Date(); d.setUTCHours(d.getUTCHours() - 30);
    where.push('created_at >= ?'); params.push(d.toISOString());
  }
  if (req.user.role === 'driver') { where.push("type = 'delivery' AND status IN ('ready','out','delivered')"); }
  const limit = Math.min(Number(req.query.limit) || 100, 300);
  const rows = all(`SELECT id FROM orders ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY id DESC LIMIT ?`, ...params, limit);
  const counts = Object.fromEntries(all(`SELECT status, COUNT(*) n FROM orders WHERE created_at >= ? GROUP BY status`, new Date(Date.now() - 36 * 3600_000).toISOString()).map((x) => [x.status, x.n]));
  res.json({ orders: rows.map((x) => staffOrder(getOrder(x.id))), counts, flow: FLOW, labels: STATUS_LABELS });
});

r.get('/orders/:id', can('orders'), (req, res) => {
  const o = getOrder(Number(req.params.id));
  if (!o) throw new HttpError(404, 'الطلب مش موجود');
  res.json(staffOrder(o));
});

r.post('/orders/:id/status', can('orders'), (req, res) => {
  const next = String(req.body?.status || '');
  const role = req.user.role;
  // المطبخ: لحد "جاهز" · المندوب: خرج/اتسلّم بس · الإلغاء للإدارة والكاشير
  if (role === 'kitchen' && !['confirmed', 'preparing', 'ready'].includes(next)) throw new HttpError(403, 'المطبخ يقدر يحرّك الطلب لحد "جاهز" بس');
  if (role === 'driver' && !['out', 'delivered'].includes(next)) throw new HttpError(403, 'المندوب يقدر يعلّم "خرج" و"اتسلّم" بس');
  if (next === 'cancelled' && !['owner', 'manager', 'cashier'].includes(role)) throw new HttpError(403, 'الإلغاء للإدارة والكاشير بس');
  if (next === 'delivered' && req.body?.pin != null) {
    const o = get('SELECT delivery_pin FROM orders WHERE id = ?', Number(req.params.id));
    if (o?.delivery_pin && String(req.body.pin) !== o.delivery_pin) throw bad('كود الاستلام غلط');
  }
  res.json(staffOrder(setOrderStatus(Number(req.params.id), next, req.user, { reason: req.body?.reason })));
});

r.patch('/orders/:id', can('orders'), (req, res) => {
  const id = Number(req.params.id);
  const o = getOrder(id);
  if (!o) throw new HttpError(404, 'الطلب مش موجود');
  if ('internalNote' in (req.body || {})) {
    run('UPDATE orders SET internal_note = ?, updated_at = ? WHERE id = ?', str(req.body.internalNote, 500), nowIso(), id);
    logActivity(req.user, `كتب ملاحظة داخلية على #${o.code}`, 'orders');
  }
  if ('driverId' in (req.body || {})) {
    if (!['owner', 'manager', 'cashier'].includes(req.user.role)) throw new HttpError(403, 'مش عندك صلاحية تعيين مندوب');
    const d = req.body.driverId ? get('SELECT * FROM drivers WHERE id = ? AND active = 1', Number(req.body.driverId)) : null;
    if (req.body.driverId && !d) throw bad('المندوب ده مش متاح');
    run('UPDATE orders SET driver_id = ?, updated_at = ? WHERE id = ?', d?.id ?? null, nowIso(), id);
    logActivity(req.user, d ? `عيّن ${d.name} لطلب #${o.code}` : `شال المندوب من #${o.code}`, 'delivery');
  }
  const updated = staffOrder(getOrder(id));
  broadcast('order', updated);
  res.json(updated);
});

/* ============================ Drivers ============================ */
r.get('/drivers', can('delivery'), (req, res) => {
  const today = new Date(Date.now() - 24 * 3600_000).toISOString();
  res.json(all(`SELECT d.*, (SELECT COUNT(*) FROM orders o WHERE o.driver_id = d.id AND o.status = 'out') AS busy,
    (SELECT COUNT(*) FROM orders o WHERE o.driver_id = d.id AND o.status = 'delivered' AND o.updated_at >= ?) AS today
    FROM drivers d ORDER BY d.active DESC, d.name`, today));
});
r.post('/drivers', can('catalog'), (req, res) => {
  const name = str(req.body?.name, 60, { required: true, label: 'اسم المندوب' });
  const phone = normPhone(req.body?.phone);
  if (!PHONE_RE.test(phone)) throw bad('رقم موبايل المندوب مش صحيح');
  const x = run('INSERT INTO drivers (name, phone) VALUES (?, ?)', name, phone);
  logActivity(req.user, `أضاف مندوب: ${name}`, 'delivery');
  res.status(201).json(get('SELECT * FROM drivers WHERE id = ?', Number(x.lastInsertRowid)));
});
r.patch('/drivers/:id', can('catalog'), (req, res) => {
  const d = get('SELECT * FROM drivers WHERE id = ?', Number(req.params.id));
  if (!d) throw new HttpError(404, 'المندوب مش موجود');
  const name = req.body?.name != null ? str(req.body.name, 60, { required: true, label: 'الاسم' }) : d.name;
  const phone = req.body?.phone != null ? normPhone(req.body.phone) : d.phone;
  if (!PHONE_RE.test(phone)) throw bad('رقم الموبايل مش صحيح');
  const active = req.body?.active != null ? (req.body.active ? 1 : 0) : d.active;
  run('UPDATE drivers SET name = ?, phone = ?, active = ? WHERE id = ?', name, phone, active, d.id);
  res.json(get('SELECT * FROM drivers WHERE id = ?', d.id));
});

/* ============================ Catalog ============================ */
r.get('/catalog', can('orders'), (req, res) => res.json(loadCatalog({ includeHidden: true })));

const slugify = (s) => String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function saveProduct(body, existingId, user) {
  const name = str(body.name, 80, { required: true, label: 'اسم المنتج' });
  const cat = get('SELECT id FROM categories WHERE id = ?', String(body.cat || ''));
  if (!cat) throw bad('اختار القسم');
  const sizes = Array.isArray(body.sizes) ? body.sizes : [];
  if (!sizes.length) throw bad('لازم مقاس واحد على الأقل بسعره');
  const cleanSizes = sizes.map((s, i) => ({
    code: str(s.id || s.code, 10) || `S${i + 1}`,
    label: str(s.label, 40, { required: true, label: 'اسم المقاس' }),
    price: int(s.price, { min: 0, max: 100000, label: 'السعر' }),
  }));
  if (new Set(cleanSizes.map((s) => s.code)).size !== cleanSizes.length) throw bad('فيه مقاسين بنفس الكود');
  const badge = ['best', 'new', 'featured'].includes(body.badge) ? body.badge : null;
  const optionSet = ['sandwich', 'meal', 'side'].includes(body.options) ? body.options : null;
  const image = body.image ? String(body.image).slice(0, 300) : null;
  if (image && !/^\/(images|uploads)\//.test(image)) throw bad('مسار الصورة مش صحيح');

  return tx(() => {
    let id = existingId;
    if (!id) {
      id = slugify(body.id || body.nameEn) || `p-${randomBytes(4).toString('hex')}`;
      if (get('SELECT 1 FROM products WHERE id = ?', id)) id = `${id}-${randomBytes(2).toString('hex')}`;
      const sort = (get('SELECT MAX(sort) m FROM products').m ?? 0) + 1;
      run('INSERT INTO products (id, category_id, name, sort) VALUES (?, ?, ?, ?)', id, cat.id, name, sort);
    }
    run(`UPDATE products SET category_id = ?, name = ?, name_en = ?, description = ?, image = ?, badge = ?, option_set = ?, available = ?, updated_at = ? WHERE id = ?`,
      cat.id, name, str(body.nameEn, 80), str(body.desc, 300) || '', image, badge, optionSet, body.soldOut ? 0 : 1, nowIso(), id);
    run('DELETE FROM product_sizes WHERE product_id = ?', id);
    cleanSizes.forEach((s, i) => run('INSERT INTO product_sizes (product_id, code, label, price, sort) VALUES (?, ?, ?, ?, ?)', id, s.code, s.label, s.price, i));
    logActivity(user, `${existingId ? 'عدّل' : 'أضاف'} منتج: ${name} (${cleanSizes.map((s) => `${s.label} ${s.price}`).join(' / ')})`, 'products');
    return loadCatalog({ includeHidden: true }).products.find((p) => p.id === id);
  });
}
r.post('/products', can('catalog'), (req, res) => { const p = saveProduct(req.body || {}, null, req.user); broadcast('catalog', {}); res.status(201).json(p); });
r.put('/products/:id', can('catalog'), (req, res) => {
  if (!get('SELECT 1 FROM products WHERE id = ? AND archived = 0', req.params.id)) throw new HttpError(404, 'المنتج مش موجود');
  const p = saveProduct(req.body || {}, req.params.id, req.user); broadcast('catalog', {}); res.json(p);
});
r.patch('/products/:id/availability', can('inventory'), (req, res) => {
  const p = get('SELECT * FROM products WHERE id = ?', req.params.id);
  if (!p) throw new HttpError(404, 'المنتج مش موجود');
  const available = req.body?.available ? 1 : 0;
  run('UPDATE products SET available = ?, updated_at = ? WHERE id = ?', available, nowIso(), p.id);
  logActivity(req.user, `علّم "${p.name}" ${available ? 'متاح' : 'غير متاح'}`, 'products');
  broadcast('catalog', {});
  res.json({ id: p.id, available: !!available });
});
r.delete('/products/:id', can('catalog'), (req, res) => {
  const p = get('SELECT * FROM products WHERE id = ?', req.params.id);
  if (!p) throw new HttpError(404, 'المنتج مش موجود');
  run('UPDATE products SET archived = 1, available = 0, updated_at = ? WHERE id = ?', nowIso(), p.id);
  logActivity(req.user, `شال منتج من المنيو: ${p.name}`, 'products');
  broadcast('catalog', {});
  res.json({ ok: true });
});

/* رفع صور المنتجات */
const upload = multer({
  storage: multer.diskStorage({
    destination: config.uploadsDir,
    filename: (req, file, cb) => cb(null, `${Date.now()}-${randomBytes(6).toString('hex')}${extname(file.originalname).toLowerCase().replace(/[^.a-z]/g, '') || '.jpg'}`),
  }),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => cb(['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype) ? null : bad('الصورة لازم تكون JPG أو PNG أو WebP'), true),
});
r.post('/upload', can('catalog'), upload.single('image'), (req, res) => {
  if (!req.file) throw bad('اختار صورة');
  res.status(201).json({ url: `/uploads/${req.file.filename}` });
});

/* الأقسام */
r.post('/categories', can('catalog'), (req, res) => {
  const name = str(req.body?.name, 50, { required: true, label: 'اسم القسم' });
  const id = slugify(req.body?.id) || `cat-${randomBytes(3).toString('hex')}`;
  if (get('SELECT 1 FROM categories WHERE id = ?', id)) throw bad('فيه قسم بنفس الكود');
  const sort = (get('SELECT MAX(sort) m FROM categories').m ?? 0) + 1;
  run('INSERT INTO categories (id, name, icon, image, sort, compact) VALUES (?, ?, ?, ?, ?, ?)', id, name, str(req.body?.icon, 20) || 'grid', str(req.body?.image, 300), sort, req.body?.compact ? 1 : 0);
  logActivity(req.user, `أضاف قسم: ${name}`, 'products');
  broadcast('catalog', {});
  res.status(201).json(get('SELECT * FROM categories WHERE id = ?', id));
});
r.put('/categories/:id', can('catalog'), (req, res) => {
  const c = get('SELECT * FROM categories WHERE id = ?', req.params.id);
  if (!c) throw new HttpError(404, 'القسم مش موجود');
  const b = req.body || {};
  run('UPDATE categories SET name = ?, icon = ?, image = ?, visible = ?, compact = ? WHERE id = ?',
    b.name != null ? str(b.name, 50, { required: true, label: 'الاسم' }) : c.name, b.icon != null ? str(b.icon, 20) : c.icon,
    b.image !== undefined ? str(b.image, 300) : c.image, b.visible != null ? (b.visible ? 1 : 0) : c.visible, b.compact != null ? (b.compact ? 1 : 0) : c.compact, c.id);
  logActivity(req.user, `عدّل قسم: ${c.name}`, 'products');
  broadcast('catalog', {});
  res.json(get('SELECT * FROM categories WHERE id = ?', c.id));
});
r.post('/categories/reorder', can('catalog'), (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(String) : [];
  tx(() => ids.forEach((id, i) => run('UPDATE categories SET sort = ? WHERE id = ?', i, id)));
  logActivity(req.user, 'غيّر ترتيب الأقسام', 'products');
  broadcast('catalog', {});
  res.json({ ok: true });
});
r.delete('/categories/:id', can('catalog'), (req, res) => {
  const n = get('SELECT COUNT(*) n FROM products WHERE category_id = ? AND archived = 0', req.params.id).n;
  if (n) throw new HttpError(409, `القسم فيه ${n} صنف — انقلهم أو اخفي القسم بدل ما تمسحه`);
  run('DELETE FROM categories WHERE id = ?', req.params.id);
  broadcast('catalog', {});
  res.json({ ok: true });
});

/* خيارات صفحة المنتج (إضافات / صوصات / مشروب) */
r.put('/option-groups/:key', can('catalog'), (req, res) => {
  const g = get('SELECT * FROM option_groups WHERE key = ?', req.params.key);
  if (!g) throw new HttpError(404, 'المجموعة مش موجودة');
  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  tx(() => {
    run('DELETE FROM option_items WHERE group_key = ?', g.key);
    items.forEach((it, i) => {
      if (!get('SELECT 1 FROM products WHERE id = ?', String(it.id))) return;
      run('INSERT INTO option_items (group_key, product_id, label, sort) VALUES (?, ?, ?, ?)', g.key, String(it.id), str(it.label, 60, { required: true, label: 'اسم الخيار' }), i);
    });
  });
  logActivity(req.user, `عدّل خيارات "${g.label}"`, 'products');
  broadcast('catalog', {});
  res.json(loadCatalog({ includeHidden: true }).optionGroups[g.key]);
});

/* ============================ Inventory ============================ */
r.get('/inventory', can('inventory'), (req, res) => res.json(all('SELECT * FROM inventory ORDER BY item')));
r.post('/inventory', can('inventory'), (req, res) => {
  const item = str(req.body?.item, 60, { required: true, label: 'اسم الخامة' });
  if (get('SELECT 1 FROM inventory WHERE item = ?', item)) throw bad('الخامة دي موجودة');
  run('INSERT INTO inventory (item, unit, qty, min_qty) VALUES (?, ?, ?, ?)', item, str(req.body?.unit, 20, { required: true, label: 'الوحدة' }), Number(req.body?.qty) || 0, Number(req.body?.min_qty) || 0);
  logActivity(req.user, `أضاف خامة: ${item}`, 'inventory');
  res.status(201).json(get('SELECT * FROM inventory WHERE item = ?', item));
});
r.patch('/inventory/:id', can('inventory'), (req, res) => {
  const it = get('SELECT * FROM inventory WHERE id = ?', Number(req.params.id));
  if (!it) throw new HttpError(404, 'الخامة مش موجودة');
  let qty = it.qty;
  if (req.body?.adjust != null) qty = Math.max(0, it.qty + Number(req.body.adjust));
  if (req.body?.qty != null) qty = Math.max(0, Number(req.body.qty));
  if (!Number.isFinite(qty)) throw bad('الكمية مش صحيحة');
  const min = req.body?.min_qty != null ? Math.max(0, Number(req.body.min_qty)) : it.min_qty;
  run('UPDATE inventory SET qty = ?, min_qty = ?, updated_at = ? WHERE id = ?', qty, min, nowIso(), it.id);
  logActivity(req.user, `حدّث مخزون ${it.item}: ${it.qty} ← ${qty} ${it.unit}`, 'inventory');
  if (qty <= min && it.qty > it.min_qty) notify('stock', qty === 0 ? `${it.item} خلص من المخزون` : `${it.item} قرب يخلص`, `فاضل ${qty} ${it.unit} · الحد الأدنى ${min}`, '/admin/inventory');
  res.json(get('SELECT * FROM inventory WHERE id = ?', it.id));
});
r.delete('/inventory/:id', can('catalog'), (req, res) => { run('DELETE FROM inventory WHERE id = ?', Number(req.params.id)); res.json({ ok: true }); });

/* ============================ Coupons ============================ */
r.get('/coupons', can('offers'), (req, res) => res.json(all('SELECT * FROM coupons ORDER BY created_at DESC')));
function couponBody(b) {
  const type = b.type === 'fixed' ? 'fixed' : 'percent';
  const value = int(b.value, { min: 1, max: type === 'percent' ? 100 : 10000, label: 'قيمة الخصم' });
  const day = (d) => (d ? new Date(`${String(d).slice(0, 10)}T23:59:59+02:00`).toISOString() : null);
  return {
    type, value,
    min_order: int(b.min_order || 0, { max: 100000, label: 'الحد الأدنى' }),
    max_discount: b.max_discount ? int(b.max_discount, { min: 1, max: 100000, label: 'أقصى خصم' }) : null,
    usage_limit: b.usage_limit ? int(b.usage_limit, { min: 1, max: 1000000, label: 'عدد مرات الاستخدام' }) : null,
    ends_at: day(b.ends_at), active: b.active === false ? 0 : 1, description: str(b.description, 160) || '',
  };
}
r.post('/coupons', can('offers'), (req, res) => {
  const code = String(req.body?.code || '').trim().toUpperCase();
  if (!/^[A-Z0-9_-]{3,20}$/.test(code)) throw bad('الكود لازم يكون من 3 لـ 20 حرف إنجليزي أو رقم');
  if (get('SELECT 1 FROM coupons WHERE code = ?', code)) throw bad('الكود ده موجود قبل كده');
  const c = couponBody(req.body || {});
  run('INSERT INTO coupons (code, type, value, min_order, max_discount, usage_limit, ends_at, active, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    code, c.type, c.value, c.min_order, c.max_discount, c.usage_limit, c.ends_at, c.active, c.description);
  logActivity(req.user, `عمل كوبون ${code}`, 'offers');
  res.status(201).json(get('SELECT * FROM coupons WHERE code = ?', code));
});
r.put('/coupons/:code', can('offers'), (req, res) => {
  const old = get('SELECT * FROM coupons WHERE code = ?', req.params.code);
  if (!old) throw new HttpError(404, 'الكوبون مش موجود');
  const c = couponBody({ ...old, ends_at: old.ends_at?.slice(0, 10), ...req.body });
  run('UPDATE coupons SET type = ?, value = ?, min_order = ?, max_discount = ?, usage_limit = ?, ends_at = ?, active = ?, description = ? WHERE code = ?',
    c.type, c.value, c.min_order, c.max_discount, c.usage_limit, c.ends_at, c.active, c.description, old.code);
  logActivity(req.user, `عدّل كوبون ${old.code}`, 'offers');
  res.json(get('SELECT * FROM coupons WHERE code = ?', old.code));
});
r.delete('/coupons/:code', can('offers'), (req, res) => {
  run('DELETE FROM coupons WHERE code = ?', req.params.code);
  logActivity(req.user, `مسح كوبون ${req.params.code}`, 'offers');
  res.json({ ok: true });
});

/* ============================ Customers ============================ */
r.get('/customers', can('customers'), (req, res) => {
  const q = String(req.query.q || '').trim();
  const rows = all(`SELECT c.*, (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id) AS all_orders FROM customers c
    ${q ? 'WHERE c.name LIKE ? OR c.phone LIKE ?' : ''} ORDER BY c.last_order_at DESC LIMIT 300`, ...(q ? [`%${q}%`, `%${normPhone(q)}%`] : []));
  const month = new Date(Date.now() - 30 * 86400_000).toISOString();
  res.json({
    customers: rows,
    stats: {
      total: get('SELECT COUNT(*) n FROM customers').n,
      month: get('SELECT COUNT(*) n FROM customers WHERE last_order_at >= ?', month).n,
      repeat: get('SELECT COUNT(*) n FROM customers WHERE orders_count >= 2').n,
    },
  });
});
r.patch('/customers/:id', can('customers'), (req, res) => {
  const c = get('SELECT * FROM customers WHERE id = ?', Number(req.params.id));
  if (!c) throw new HttpError(404, 'العميل مش موجود');
  if (req.body?.blocked != null && !['owner', 'manager'].includes(req.user.role)) throw new HttpError(403, 'الحظر للإدارة بس');
  run('UPDATE customers SET notes = ?, blocked = ? WHERE id = ?', req.body?.notes !== undefined ? str(req.body.notes, 300) : c.notes, req.body?.blocked != null ? (req.body.blocked ? 1 : 0) : c.blocked, c.id);
  if (req.body?.blocked != null) logActivity(req.user, `${req.body.blocked ? 'حظر' : 'فك حظر'} العميل ${c.name}`, 'customers');
  res.json(get('SELECT * FROM customers WHERE id = ?', c.id));
});

/* ============================ Reviews ============================ */
r.get('/reviews', can('reviews'), (req, res) => {
  res.json(all(`SELECT r.*, o.code, o.name AS customer, o.type FROM reviews r JOIN orders o ON o.id = r.order_id ORDER BY r.id DESC LIMIT 200`)
    .map((x) => ({ ...x, products: JSON.parse(x.products) })));
});
r.patch('/reviews/:id', can('reviews'), (req, res) => {
  const rv = get('SELECT r.*, o.code FROM reviews r JOIN orders o ON o.id = r.order_id WHERE r.id = ?', Number(req.params.id));
  if (!rv) throw new HttpError(404, 'التقييم مش موجود');
  const status = ['pending', 'published', 'hidden'].includes(req.body?.status) ? req.body.status : rv.status;
  run('UPDATE reviews SET status = ?, reply = ? WHERE id = ?', status, req.body?.reply !== undefined ? str(req.body.reply, 300) : rv.reply, rv.id);
  logActivity(req.user, `${status === 'published' ? 'نشر' : status === 'hidden' ? 'أخفى' : 'عدّل'} تقييم الطلب #${rv.code}`, 'reviews');
  res.json({ ok: true, status });
});

/* ============================ Reports ============================ */
r.get('/reports', can('reports'), (req, res) => {
  const today = cairoDate();
  const re = /^\d{4}-\d{2}-\d{2}$/;
  const to = re.test(req.query.to) ? req.query.to : today;
  const from = re.test(req.query.from) ? req.query.from : shiftDate(to, -6);
  const orders = ordersBetween(from, to);
  const days = [];
  for (let d = from; d <= to && days.length < 92; d = shiftDate(d, 1)) days.push({ date: d, sales: 0, count: 0 });
  const valid = orders.filter((o) => o.status !== 'cancelled');
  valid.forEach((o) => { const x = days.find((d) => d.date === cairoDate(new Date(o.created_at))); if (x) { x.sales += o.total; x.count += 1; } });
  const ids = valid.map((o) => o.id);
  res.json({
    from, to, summary: summarize(orders), days,
    split: { delivery: valid.filter((o) => o.type === 'delivery').length, pickup: valid.filter((o) => o.type === 'pickup').length },
    discounts: valid.reduce((a, o) => a + o.discount, 0),
    deliveryFees: valid.reduce((a, o) => a + o.delivery_fee, 0),
    topItems: topItems(ids, 10),
    byZone: Object.entries(valid.filter((o) => o.area).reduce((m, o) => { m[o.area] = (m[o.area] || 0) + 1; return m; }, {})).map(([area, count]) => ({ area, count })),
    prepMinutes: prepMinutes(ids),
  });
});

/* ============================ Staff ============================ */
r.get('/staff', can('staff'), (req, res) => res.json({
  users: all('SELECT id, name, email, role, active, last_seen, created_at FROM users ORDER BY id'),
  roles: ROLES, permissions: PERMISSIONS,
}));
r.post('/staff', can('staff'), (req, res) => {
  const name = str(req.body?.name, 60, { required: true, label: 'الاسم' });
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw bad('الإيميل مش صحيح');
  if (!ROLES[req.body?.role]) throw bad('اختار الدور');
  if (!validPassword(req.body?.password)) throw bad('الباسورد لازم يكون 8 حروف على الأقل');
  if (get('SELECT 1 FROM users WHERE email = ?', email)) throw bad('الإيميل ده مستخدم');
  const x = run('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)', name, email, hashPassword(req.body.password), req.body.role);
  logActivity(req.user, `أضاف موظف: ${name} (${ROLES[req.body.role]})`, 'staff');
  res.status(201).json(get('SELECT id, name, email, role, active FROM users WHERE id = ?', Number(x.lastInsertRowid)));
});
r.put('/staff/:id', can('staff'), (req, res) => {
  const u = get('SELECT * FROM users WHERE id = ?', Number(req.params.id));
  if (!u) throw new HttpError(404, 'الموظف مش موجود');
  const role = req.body?.role && ROLES[req.body.role] ? req.body.role : u.role;
  const active = req.body?.active != null ? (req.body.active ? 1 : 0) : u.active;
  if (u.role === 'owner' && (role !== 'owner' || !active)) {
    const owners = get("SELECT COUNT(*) n FROM users WHERE role = 'owner' AND active = 1").n;
    if (owners <= 1) throw bad('لازم يفضل حساب صاحب مطعم واحد على الأقل شغّال');
  }
  let bump = role !== u.role || active !== u.active ? 1 : 0;
  if (req.body?.password) {
    if (!validPassword(req.body.password)) throw bad('الباسورد لازم يكون 8 حروف على الأقل');
    run('UPDATE users SET password_hash = ? WHERE id = ?', hashPassword(req.body.password), u.id);
    bump = 1;
  }
  run('UPDATE users SET name = ?, role = ?, active = ?, token_version = token_version + ? WHERE id = ?', str(req.body?.name, 60) || u.name, role, active, bump, u.id);
  logActivity(req.user, `عدّل بيانات الموظف ${u.name}`, 'staff');
  res.json(get('SELECT id, name, email, role, active FROM users WHERE id = ?', u.id));
});

/* ============================ Settings & zones ============================ */
const EDITABLE = ['restaurant', 'ordering', 'payments', 'home', 'notifications'];
r.get('/settings', can('orders'), (req, res) => {
  const s = allSettings();
  res.json({ ...s, zones: all('SELECT * FROM delivery_zones ORDER BY sort, name') });
});
r.put('/settings/:key', (req, res, next) => (req.params.key === 'home' ? can('cms') : can('settings'))(req, res, next), (req, res) => {
  const key = req.params.key;
  if (!EDITABLE.includes(key)) throw bad('الإعداد ده مش موجود');
  const current = getSetting(key, {});
  const value = { ...current, ...(req.body || {}) };
  if (key === 'ordering') {
    if (value.hours && (!/^\d{2}:\d{2}$/.test(value.hours.open || '') || !/^\d{2}:\d{2}$/.test(value.hours.close || ''))) throw bad('مواعيد العمل لازم تكون بالشكل 12:00');
    value.minOrder = int(value.minOrder || 0, { max: 10000, label: 'الحد الأدنى' });
    if (req.body.hours !== undefined || req.body.hoursText !== undefined) setSetting('setup', { ...getSetting('setup', {}), hoursReviewed: true });
  }
  if (key === 'payments') {
    for (const k of ['wallet', 'card']) if (value[k]?.enabled) throw bad('الدفع الإلكتروني محتاج ربط ببوابة دفع الأول');
    value.cash = { ...value.cash, enabled: true };
  }
  setSetting(key, value);
  logActivity(req.user, `عدّل الإعدادات (${key})`, 'settings');
  broadcast('settings', { key });
  res.json(value);
});
/* إيقاف/تشغيل استقبال الطلبات — مسموح للمدير والكاشير كمان */
r.post('/ordering/open', (req, res) => {
  if (!['owner', 'manager', 'cashier'].includes(req.user.role)) throw new HttpError(403, 'مش عندك صلاحية');
  const value = { ...getSetting('ordering', {}), open: !!req.body?.open };
  setSetting('ordering', value);
  logActivity(req.user, value.open ? 'شغّل استقبال الطلبات' : 'وقّف استقبال الطلبات مؤقتًا', 'settings');
  broadcast('settings', { key: 'ordering' });
  res.json(value);
});

r.post('/zones', can('settings'), (req, res) => {
  const name = str(req.body?.name, 60, { required: true, label: 'اسم المنطقة' });
  if (get('SELECT 1 FROM delivery_zones WHERE name = ?', name)) throw bad('المنطقة دي موجودة');
  run('INSERT INTO delivery_zones (name, fee, eta_min, eta_max, sort) VALUES (?, ?, ?, ?, ?)', name, int(req.body?.fee, { max: 1000, label: 'رسوم التوصيل' }),
    int(req.body?.eta_min ?? 40, { max: 300, label: 'الوقت' }), int(req.body?.eta_max ?? 50, { max: 300, label: 'الوقت' }), 99);
  logActivity(req.user, `أضاف منطقة توصيل: ${name}`, 'settings');
  res.status(201).json(get('SELECT * FROM delivery_zones WHERE name = ?', name));
});
r.put('/zones/:id', can('settings'), (req, res) => {
  const z = get('SELECT * FROM delivery_zones WHERE id = ?', Number(req.params.id));
  if (!z) throw new HttpError(404, 'المنطقة مش موجودة');
  const b = { ...z, ...req.body };
  const etaMin = int(b.eta_min, { max: 300, label: 'الوقت' });
  const etaMax = int(b.eta_max, { max: 300, label: 'الوقت' });
  if (etaMax < etaMin) throw bad('أقصى وقت لازم يكون أكبر من أقل وقت');
  run('UPDATE delivery_zones SET name = ?, fee = ?, eta_min = ?, eta_max = ?, active = ? WHERE id = ?',
    str(b.name, 60, { required: true, label: 'الاسم' }), int(b.fee, { max: 1000, label: 'رسوم التوصيل' }), etaMin, etaMax, b.active ? 1 : 0, z.id);
  setSetting('setup', { ...getSetting('setup', {}), zonesReviewed: true });
  logActivity(req.user, `عدّل منطقة ${z.name}: رسوم ${b.fee} ج.م`, 'settings');
  res.json(get('SELECT * FROM delivery_zones WHERE id = ?', z.id));
});
r.post('/setup/zones-reviewed', can('settings'), (req, res) => {
  setSetting('setup', { ...getSetting('setup', {}), zonesReviewed: true });
  res.json({ ok: true });
});

/* ============================ Notifications, messages, logs ============================ */
r.get('/notifications', (req, res) => res.json({
  items: all('SELECT * FROM notifications ORDER BY id DESC LIMIT 100'),
  unread: get('SELECT COUNT(*) n FROM notifications WHERE read = 0').n,
}));
r.post('/notifications/read-all', (req, res) => { run('UPDATE notifications SET read = 1 WHERE read = 0'); res.json({ ok: true }); });
r.post('/notifications/:id/read', (req, res) => { run('UPDATE notifications SET read = 1 WHERE id = ?', Number(req.params.id)); res.json({ ok: true }); });
r.get('/messages', can('customers'), (req, res) => res.json(all('SELECT * FROM contact_messages ORDER BY id DESC LIMIT 200')));
r.patch('/messages/:id', can('customers'), (req, res) => { run('UPDATE contact_messages SET handled = ? WHERE id = ?', req.body?.handled ? 1 : 0, Number(req.params.id)); res.json({ ok: true }); });
r.get('/logs', can('logs'), (req, res) => {
  const mod = req.query.module ? String(req.query.module) : null;
  res.json(all(`SELECT * FROM activity_logs ${mod ? 'WHERE module = ?' : ''} ORDER BY id DESC LIMIT 300`, ...(mod ? [mod] : [])));
});

export default r;
