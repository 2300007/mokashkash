// إنشاء أو إعادة تعيين حساب مدير من الترمينال:
//   npm run create-admin -- email@example.com "Password123" "الاسم"
import { get, run } from './db.js';
import { hashPassword, validPassword } from './auth.js';

const [email, password, name = 'صاحب المطعم'] = process.argv.slice(2);
if (!email || !validPassword(password)) {
  console.error('الاستخدام: npm run create-admin -- email@example.com "باسورد 8 حروف على الأقل" "الاسم"');
  process.exit(1);
}
const existing = get('SELECT id FROM users WHERE email = ?', email);
if (existing) {
  run('UPDATE users SET password_hash = ?, role = ?, active = 1, token_version = token_version + 1 WHERE id = ?', hashPassword(password), 'owner', existing.id);
  console.log(`✓ اتغيّر باسورد ${email} (Owner)`);
} else {
  run('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)', name, email, hashPassword(password), 'owner');
  console.log(`✓ اتعمل حساب ${email} (Owner)`);
}
