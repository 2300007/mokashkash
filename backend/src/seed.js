import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './config.js';
import { get, run, setSetting, tx } from './db.js';
import { hashPassword } from './auth.js';
import { CATEGORIES, OPTION_GROUPS, PRODUCTS } from './seed-data.js';

/* القيم الافتراضية للإعدادات — كلها تتعدل من لوحة التحكم ← الإعدادات */
export const DEFAULT_SETTINGS = {
  restaurant: {
    name: 'مكشكش',
    nameEn: 'Mokashkash',
    tagline: 'بروست مقرمش وساندوتشات بصوصات مكشكش',
    branchName: 'فرع ريست مول',
    address: 'ريست مول – طوخ طنبشا، أمام جامعة المنوفية الأهلية، بركة السبع',
    shortAddress: 'ريست مول – طوخ طنبشا، بركة السبع',
    mapsQuery: 'ريست مول طوخ طنبشا بركة السبع',
    phones: ['010 35 00 35 76', '010 35 10 46 51'],
    whatsapp: '201035003576',
    social: { facebook: '', instagram: '', tiktok: '' },
  },
  ordering: {
    open: true,                 // زرار استقبال الطلبات
    hours: null,                // { open: '12:00', close: '02:00' } — null = مفيش قيود
    hoursText: '',              // النص اللي بيظهر للعميل
    minOrder: 0,
    pickupEta: [15, 25],
    allowCustomerCancel: true,
  },
  payments: {
    cash: { enabled: true, label: 'كاش عند الاستلام' },
    wallet: { enabled: false, label: 'محفظة إلكترونية / InstaPay', note: 'قريبًا' },
    card: { enabled: false, label: 'بطاقة بنكية', note: 'قريبًا' },
  },
  home: {
    blocks: { hero: true, categories: true, offer: true, bestSellers: true, combos: true, why: true, info: true },
    heroTitle: 'جعان؟\nمكشكش عندك!',
    heroText: 'بروست مقرمش، ساندوتشات راوند وبيف، ريزو وبطاطس بصوصات مكشكش — من المطبخ لحد بابك.',
  },
  notifications: { newOrderSound: true },
  setup: { zonesReviewed: false, hoursReviewed: false },
};

export function seedIfEmpty({ log = console.log } = {}) {
  const hasMenu = get('SELECT COUNT(*) n FROM categories').n > 0;
  if (!hasMenu) {
    tx(() => {
      CATEGORIES.forEach((c, i) => run(
        'INSERT INTO categories (id, name, icon, image, sort, compact) VALUES (?, ?, ?, ?, ?, ?)',
        c.id, c.name, c.icon, c.image, i, ['extras', 'sauces', 'drinks'].includes(c.id) ? 1 : 0,
      ));
      PRODUCTS.forEach((p, i) => {
        run(
          'INSERT INTO products (id, category_id, name, description, image, badge, option_set, available, sort) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
          p.id, p.cat, p.name, p.desc || '', p.image, p.badge || null, p.options || null, p.soldOut ? 0 : 1, i,
        );
        p.sizes.forEach((s, j) => run('INSERT INTO product_sizes (product_id, code, label, price, sort) VALUES (?, ?, ?, ?, ?)', p.id, s.id, s.label, s.price, j));
      });
      const groups = [['extras', 'إضافات', 1], ['sauces', 'صوصات', 1], ['drinks', 'مشروب', 0]];
      groups.forEach(([k, l, m], i) => run('INSERT INTO option_groups (key, label, multi, sort) VALUES (?, ?, ?, ?)', k, l, m, i));
      Object.entries(OPTION_GROUPS).forEach(([k, items]) => items
        .filter((o) => o.id !== 'none')
        .forEach((o, i) => run('INSERT INTO option_items (group_key, product_id, label, sort) VALUES (?, ?, ?, ?)', k, o.id, o.label, i)));

      // مناطق التوصيل — الرسوم مبدئية لازم صاحب المطعم يراجعها
      [['بركة السبع', 20], ['طوخ طنبشا', 20], ['شبين الكوم', 20]].forEach(([n, f], i) => run('INSERT INTO delivery_zones (name, fee, eta_min, eta_max, sort) VALUES (?, ?, 40, 50, ?)', n, f, i));

      // خامات المخزون الأساسية (الكميات صفر لحد ما تتسجل)
      [['صدور فيليه', 'كجم', 10], ['بروست (قطع)', 'قطعة', 80], ['عيش راوند', 'رغيف', 60], ['بطاطس', 'كجم', 15], ['صوص شيدر', 'لتر', 4], ['بيف برجر', 'قطعة', 30], ['جبنة موتزريلا', 'كجم', 3]]
        .forEach(([item, unit, min]) => run('INSERT INTO inventory (item, unit, qty, min_qty) VALUES (?, ?, 0, ?)', item, unit, min));
    });
    log(`✓ المنيو اتضاف: ${CATEGORIES.length} قسم · ${PRODUCTS.length} صنف`);
  }

  for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) {
    if (!get('SELECT 1 FROM settings WHERE key = ?', k)) setSetting(k, v);
  }

  if (get('SELECT COUNT(*) n FROM users').n === 0) {
    const email = process.env.ADMIN_EMAIL || 'admin@mokashkash.local';
    const password = process.env.ADMIN_PASSWORD || randomBytes(9).toString('base64url');
    run('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)', 'صاحب المطعم', email, hashPassword(password), 'owner');
    if (process.env.ADMIN_PASSWORD) {
      log(`✓ اتعمل حساب صاحب المطعم (${email}) بالباسورد اللي في ADMIN_PASSWORD`);
    } else {
      const file = join(ROOT, 'ADMIN-LOGIN.txt');
      writeFileSync(file, `بيانات أول دخول للوحة التحكم (/admin)\n\nالإيميل: ${email}\nالباسورد: ${password}\n\n⚠️ غيّر الباسورد من الإعدادات بعد أول دخول، وامسح الملف ده.\n`);
      log(`✓ اتعمل حساب صاحب المطعم — البيانات في backend/ADMIN-LOGIN.txt`);
    }
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  seedIfEmpty();
  console.log('Seed done.');
}
