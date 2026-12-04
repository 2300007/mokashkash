import express from 'express';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { config } from './config.js';
import { seedIfEmpty } from './seed.js';
import publicRoutes from './routes/public.js';
import adminRoutes from './routes/admin.js';

mkdirSync(config.uploadsDir, { recursive: true });
seedIfEmpty();

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '200kb' }));

// هيدرز أمان أساسية
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  });
  next();
});

app.get('/api/health', (req, res) => res.json({ ok: true, time: new Date().toISOString() }));
app.use('/api', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
app.use('/api/admin', adminRoutes);
app.use('/api', publicRoutes);
app.use('/api', (req, res) => res.status(404).json({ error: 'المسار ده مش موجود' }));

app.use('/uploads', express.static(config.uploadsDir, { maxAge: '30d', immutable: true }));

// في الإنتاج: السيرفر بيقدّم الموقع نفسه (frontend/dist)
if (existsSync(config.frontendDist)) {
  app.use(express.static(config.frontendDist, { index: false, maxAge: '1h' }));
  app.get(/^(?!\/api|\/uploads).*/, (req, res) => res.sendFile(join(config.frontendDist, 'index.html')));
}

// معالجة الأخطاء — رسالة واضحة بالعربي
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  if (err?.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ error: 'الصورة أكبر من 2 ميجا' });
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'البيانات المبعوتة مش صحيحة' });
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'حصلت مشكلة في السيرفر — جرّب تاني' : err.message, ...(err.details || {}) });
});

const server = app.listen(config.port, () => {
  console.log(`\n🍗 مكشكش API شغّال على http://localhost:${config.port}`);
  if (existsSync(config.frontendDist)) console.log(`   الموقع: http://localhost:${config.port}`);
});

const stop = () => server.close(() => process.exit(0));
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
