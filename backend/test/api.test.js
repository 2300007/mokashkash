// اختبارات تكامل للـ API: بتشغّل سيرفر حقيقي على قاعدة بيانات مؤقتة وبتمشي رحلة الطلب كاملة.
// التشغيل: npm test
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';

const PORT = 4600 + Math.floor(Math.random() * 300);
const BASE = `http://127.0.0.1:${PORT}/api`;
const DIR = mkdtempSync(join(tmpdir(), 'mk-test-'));
const ADMIN = { email: 'owner@test.local', password: 'test-pass-1234' };
let server;
let token;

const req = async (method, path, body, auth) => {
  const r = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: `Bearer ${auth}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: r.status, body: await r.json().catch(() => null) };
};
const admin = (m, p, b) => req(m, `/admin${p}`, b, token);
const line = (sizeId = 'S', qty = 1) => ({ productId: 'big-mokashkash', sizeId, qty, options: [] });
const customer = { name: 'عميل اختبار', phone: '01012345678', payment: 'cash' };

before(async () => {
  server = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', 'src/server.js'], {
    env: { ...process.env, PORT: String(PORT), DB_FILE: join(DIR, 'test.db'), ADMIN_EMAIL: ADMIN.email, ADMIN_PASSWORD: ADMIN.password, AUTH_SECRET: 'test-secret-'.padEnd(64, 'x') },
    stdio: 'ignore',
  });
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(`${BASE}/health`)).ok) break; } catch { /* لسه بيقوم */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  const login = await req('POST', '/admin/auth/login', ADMIN);
  assert.equal(login.status, 200);
  token = login.body.token;
});

after(() => {
  server?.kill();
  try { rmSync(DIR, { recursive: true, force: true }); } catch { /* ويندوز ممكن يمسك الملف */ }
});

test('bootstrap returns menu from the database', async () => {
  const { status, body } = await req('GET', '/bootstrap');
  assert.equal(status, 200);
  assert.ok(body.products.length > 50);
  const big = body.products.find((p) => p.id === 'big-mokashkash');
  assert.deepEqual(big.sizes.map((s) => s.price), [115, 150]);
});

test('admin routes need a valid token', async () => {
  assert.equal((await req('GET', '/admin/orders')).status, 401);
  assert.equal((await req('GET', '/admin/orders', null, 'forged.token')).status, 401);
  assert.equal((await req('POST', '/admin/auth/login', { ...ADMIN, password: 'wrong-password' })).status, 401);
});

test('prices are computed on the server, never trusted from the client', async () => {
  const { status, body } = await req('POST', '/orders', { ...customer, type: 'pickup', lines: [{ ...line('D', 2), price: 1 }], total: 1 });
  assert.equal(status, 201);
  assert.equal(body.subtotal, 300);
  assert.equal(body.total, 300);
});

test('delivery order: full lifecycle with PIN, tracking and one review', async () => {
  const boot = (await req('GET', '/bootstrap')).body;
  const zone = boot.zones[0];
  const created = await req('POST', '/orders', { ...customer, type: 'delivery', zoneId: zone.id, address: 'شارع الاختبار 1', lines: [line()] });
  assert.equal(created.status, 201);
  assert.equal(created.body.total, 115 + zone.fee);
  const tok = created.body.token;

  const { orders } = (await admin('GET', '/orders')).body;
  const o = orders.find((x) => x.code === created.body.code);
  for (const s of ['confirmed', 'preparing', 'ready']) assert.equal((await admin('POST', `/orders/${o.id}/status`, { status: s })).status, 200);
  assert.equal((await admin('POST', `/orders/${o.id}/status`, { status: 'delivered' })).status, 409, 'cannot skip "out"');

  const driver = await admin('POST', '/drivers', { name: 'مندوب', phone: '01099998888' });
  assert.equal(driver.status, 201);
  assert.equal((await admin('PATCH', `/orders/${o.id}`, { driverId: driver.body.id })).status, 200);
  assert.equal((await admin('POST', `/orders/${o.id}/status`, { status: 'out' })).status, 200);

  const tracked = await req('GET', `/track/${tok}`);
  assert.equal(tracked.body.status, 'out');
  assert.match(tracked.body.deliveryPin, /^\d{4}$/);
  assert.equal(tracked.body.driver.name, 'مندوب');
  assert.equal((await req('POST', `/track/${tok}/review`, { restaurant: 5 })).status, 409, 'no review before delivery');

  const wrongPin = tracked.body.deliveryPin === '0000' ? '1111' : '0000';
  assert.equal((await admin('POST', `/orders/${o.id}/status`, { status: 'delivered', pin: wrongPin })).status, 400);
  assert.equal((await admin('POST', `/orders/${o.id}/status`, { status: 'delivered', pin: tracked.body.deliveryPin })).status, 200);

  assert.equal((await req('POST', `/track/${tok}/review`, { restaurant: 5, delivery: 4, text: 'تمام' })).status, 201);
  assert.equal((await req('POST', `/track/${tok}/review`, { restaurant: 1 })).status, 409, 'only one review per order');

  const lookup = await req('POST', '/track/lookup', { code: created.body.code, phone: customer.phone });
  assert.equal(lookup.body.token, tok);
  assert.equal((await req('POST', '/track/lookup', { code: created.body.code, phone: '01000000000' })).status, 404);
});

test('coupons: minimum order and server-side discount', async () => {
  assert.equal((await admin('POST', '/coupons', { code: 'TEST10', type: 'percent', value: 10, min_order: 200 })).status, 201);
  assert.equal((await req('POST', '/coupons/check', { code: 'TEST10', lines: [line()] })).status, 400);
  const ok = await req('POST', '/coupons/check', { code: 'test10', lines: [line('D', 2)] });
  assert.equal(ok.body.discount, 30);
  const order = await req('POST', '/orders', { ...customer, type: 'pickup', couponCode: 'TEST10', lines: [line('D', 2)] });
  assert.equal(order.body.total, 270);
});

test('sold-out items and paused ordering are rejected', async () => {
  await admin('PATCH', '/products/big-mokashkash/availability', { available: false });
  assert.equal((await req('POST', '/orders', { ...customer, type: 'pickup', lines: [line()] })).status, 409);
  await admin('PATCH', '/products/big-mokashkash/availability', { available: true });

  await admin('POST', '/ordering/open', { open: false });
  assert.equal((await req('POST', '/orders', { ...customer, type: 'pickup', lines: [line()] })).status, 423);
  await admin('POST', '/ordering/open', { open: true });
  assert.equal((await req('POST', '/orders', { ...customer, type: 'pickup', lines: [line()] })).status, 201);
});

test('roles: a kitchen account cannot open settings or staff', async () => {
  const k = await admin('POST', '/staff', { name: 'مطبخ', email: 'kitchen@test.local', role: 'kitchen', password: 'kitchen-1234' });
  assert.equal(k.status, 201);
  const kt = (await req('POST', '/admin/auth/login', { email: 'kitchen@test.local', password: 'kitchen-1234' })).body.token;
  assert.equal((await req('GET', '/admin/staff', null, kt)).status, 403);
  assert.equal((await req('PUT', '/admin/settings/ordering', { minOrder: 1 }, kt)).status, 403);
  assert.equal((await req('GET', '/admin/orders', null, kt)).status, 200);
});
