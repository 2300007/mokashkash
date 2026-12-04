import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ENV_FILE = join(ROOT, '.env');

// أول تشغيل: نعمل ملف .env فيه سر التوكن (لو مش موجود)
if (!existsSync(ENV_FILE)) {
  writeFileSync(ENV_FILE, `# اتعمل تلقائيًا — متشاركش الملف ده مع حد\nAUTH_SECRET=${randomBytes(48).toString('hex')}\nPORT=4000\n`);
}
process.loadEnvFile(ENV_FILE);
if (!process.env.AUTH_SECRET) {
  const s = randomBytes(48).toString('hex');
  appendFileSync(ENV_FILE, `\nAUTH_SECRET=${s}\n`);
  process.env.AUTH_SECRET = s;
}

export const config = {
  port: Number(process.env.PORT || 4000),
  authSecret: process.env.AUTH_SECRET,
  dbFile: process.env.DB_FILE || join(ROOT, 'data', 'mokashkash.db'),
  uploadsDir: join(ROOT, 'uploads'),
  frontendDist: join(ROOT, '..', 'frontend', 'dist'),
  tokenHours: Number(process.env.TOKEN_HOURS || 12),
  timeZone: 'Africa/Cairo',
  isProd: process.env.NODE_ENV === 'production',
};

export const readJson = (f) => JSON.parse(readFileSync(f, 'utf8'));
