import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import { DemoTag, EmptyState, Notice, OrderNo, PhaseTag, Status } from '../../components/ui.jsx';
import { DEMO_ACCOUNT, DEMO_COUPONS } from '../../data/demo.js';
import { PHOTOS } from '../../data/menu.js';
import { RESTAURANT, SETTINGS, currency } from '../../data/restaurant.js';
import { useStore } from '../../context/StoreContext.jsx';

/* ---------------- Account ---------------- */
export function Account() {
  const a = DEMO_ACCOUNT;
  const navigate = useNavigate();
  const pct = Math.round((a.points / a.nextReward.points) * 100);
  const menu = [
    ['pin', 'عناويني', `${a.addresses.length} عنوان محفوظ`],
    ['heart', 'المفضلة', ''],
    ['bell', 'الإشعارات', 'حالة الطلب والعروض'],
    ['settings', 'إعدادات الحساب', 'اللغة · العربية'],
    ['phone', 'تواصل معنا', RESTAURANT.phones[0], '/contact'],
    ['shield', 'الشروط وسياسة الخصوصية', '', '/terms'],
  ];
  return (
    <div className="container page-pad">
      <div className="page-title row between wrap gap-md">
        <h1 className="display-m">حسابي</h1>
        <DemoTag>صفحة عرض — تسجيل الدخول محتاج باك إند</DemoTag>
      </div>
      <div className="account-grid">
        <div className="stack gap-lg">
          <div className="card card-pad row gap-md">
            <span className="avatar">م</span>
            <div className="grow">
              <h2 className="h3">أهلًا، {a.name.split(' ')[0]}</h2>
              <p className="body-s muted ltr">{a.phone}</p>
            </div>
            <button type="button" className="icon-btn" aria-label="تعديل البيانات"><Icon name="pencil" size={18} /></button>
          </div>

          <div className="loyalty-card">
            <div className="row between"><span className="row gap-sm label-l"><Icon name="gift" size={20} />نقاط مكشكش</span><PhaseTag /></div>
            <strong className="kpi">{a.points} نقطة</strong>
            <div className="progress progress--on-brand"><span style={{ width: `${pct}%` }} /></div>
            <p className="body-s">فاضلك {a.nextReward.points - a.points} نقطة على {a.nextReward.label}</p>
            <p className="caption-inverse">النقاط بيانات تجريبية — برنامج الولاء هيتفعّل في Phase 2</p>
          </div>

          <nav className="card account-menu" aria-label="الحساب">
            {menu.map(([icon, label, sub, to]) => (
              <Link key={label} to={to || '#'} className="account-menu__row">
                <span className="account-menu__icon"><Icon name={icon} size={20} /></span>
                <span className="grow"><strong>{label}</strong>{sub && <span className="caption d-block">{sub}</span>}</span>
                <Icon name="chevronLeft" size={18} className="subtle" />
              </Link>
            ))}
          </nav>
          <button type="button" className="btn btn--danger-outline btn--block" onClick={() => navigate('/')}><Icon name="logout" />تسجيل الخروج</button>
        </div>

        <section className="stack gap-md">
          <div className="row between"><h2 className="h2">طلباتي</h2></div>
          {a.orders.map((o) => (
            <article key={o.id} className="card card-pad stack gap-sm">
              <div className="row between gap-md">
                <h3 className="h4"><OrderNo id={o.id} /></h3>
                <Status status={o.status} />
              </div>
              <p className="body-s muted">{o.items}</p>
              <div className="row between">
                <span className="caption">{o.date}</span>
                <strong className="price-m">{currency(o.total)}</strong>
              </div>
              {o.status === 'preparing' && <Link to="/track" className="btn btn--primary btn--block">تتبع الطلب</Link>}
              {o.status === 'delivered' && (
                <div className="row gap-sm">
                  <Link to="/menu" className="btn btn--accent grow">اطلب تاني</Link>
                  <Link to="/rate" className="btn btn--secondary grow">قيّم الطلب</Link>
                </div>
              )}
            </article>
          ))}
          <p className="caption">أرقام وتواريخ الطلبات دي بيانات تجريبية للعرض.</p>
        </section>
      </div>
    </div>
  );
}

/* ---------------- Offers ---------------- */
export function Offers() {
  const { showToast } = useStore();
  const copy = (code) => { navigator.clipboard?.writeText(code); showToast(`اتنسخ الكود ${code}`); };
  return (
    <div className="container page-pad">
      <div className="page-title stack gap-sm">
        <h1 className="display-m">العروض</h1>
        <p className="muted">انسخ الكود واستخدمه في السلة. <DemoTag>العروض دي تجريبية لحد ما صاحب المطعم يحددها</DemoTag></p>
      </div>
      <div className="offers-grid">
        {DEMO_COUPONS.map((c, i) => (
          <article key={c.code} className={`offer-card ${!c.active ? 'is-off' : ''}`}>
            <img src={[PHOTOS.hero, PHOTOS.family, PHOTOS.cheddar][i % 3]} alt="" loading="lazy" width="400" height="260" />
            <div className="offer-card__body stack gap-sm">
              <div className="row between gap-sm">
                <h2 className="h3">{c.type === 'percent' ? `خصم ${c.value}%` : c.type === 'fixed' ? `خصم ${c.value} ج.م` : 'هدية'}</h2>
                {!c.active ? <span className="badge badge--muted">قريبًا</span> : <span className="badge badge--best">ساري لحد {c.ends}</span>}
              </div>
              <p className="body-s muted">{c.desc}</p>
              <div className="coupon-row">
                <span className="latin-display ltr">{c.code}</span>
                <button type="button" className="btn btn--dark btn--sm" disabled={!c.active} onClick={() => copy(c.code)}><Icon name="copy" />انسخ</button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Branches & contact ---------------- */
export function Branches() {
  const [sent, setSent] = useState(false);
  const b = RESTAURANT.branch;
  return (
    <div className="container page-pad">
      <div className="page-title"><h1 className="display-m">الفروع وتواصل معنا</h1></div>
      <div className="two-col two-col--even">
        <article className="card overflow-hidden">
          <a className="map-placeholder map-placeholder--tall" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.mapsQuery)}`} target="_blank" rel="noreferrer">
            <span className="icon-btn"><Icon name="map" /></span>
            <strong>افتح الموقع على خرائط جوجل</strong>
            <span className="caption">الخريطة المدمجة هتتضاف بعد تحديد الإحداثيات</span>
          </a>
          <div className="card-pad stack gap-md">
            <div className="row between"><h2 className="h3">{b.name}</h2><span className="badge badge--discount">الفرع الرئيسي</span></div>
            <p className="row gap-sm muted"><Icon name="pin" size={18} />{b.address}</p>
            <p className="row gap-sm muted"><Icon name="clock" size={18} />مواعيد العمل: {SETTINGS.openingHours || 'هتتحدد قريبًا'}</p>
            <div className="row gap-sm wrap">
              {RESTAURANT.phones.map((p) => <a key={p} href={`tel:${p.replace(/\s/g, '')}`} className="btn btn--secondary"><Icon name="phone" /><span className="ltr">{p}</span></a>)}
              <a href={`https://wa.me/${RESTAURANT.whatsapp}`} target="_blank" rel="noreferrer" className="btn btn--dark"><Icon name="whatsapp" />واتساب</a>
            </div>
          </div>
        </article>

        <section id="contact" className="card card-pad stack gap-lg">
          <h2 className="h3">ابعتلنا رسالة</h2>
          {sent ? (
            <Notice tone="success" icon="check">وصلتنا رسالتك، هنرد عليك في أقرب وقت. <DemoTag>الإرسال محتاج ربط بالباك إند</DemoTag></Notice>
          ) : (
            <form className="stack gap-md" onSubmit={(e) => { e.preventDefault(); setSent(true); }}>
              <div className="field"><label htmlFor="c-name">الاسم</label><input id="c-name" className="input" required /></div>
              <div className="field"><label htmlFor="c-phone">رقم الموبايل</label><input id="c-phone" className="input" required inputMode="tel" dir="ltr" placeholder="01X XXXX XXXX" /></div>
              <div className="field"><label htmlFor="c-msg">رسالتك</label><textarea id="c-msg" className="textarea" required /></div>
              <button type="submit" className="btn btn--primary btn--lg">ابعت</button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}

/* ---------------- Login (phone + OTP) ---------------- */
export function Login() {
  const [step, setStep] = useState('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState(['', '', '', '']);
  const [secs, setSecs] = useState(45);
  const refs = useRef([]);
  const navigate = useNavigate();
  useEffect(() => {
    if (step !== 'otp' || secs <= 0) return undefined;
    const t = setTimeout(() => setSecs((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [step, secs]);
  const valid = /^01[0125][0-9]{8}$/.test(phone.replace(/\s/g, ''));
  const setDigit = (i, v) => {
    const d = v.replace(/\D/g, '').slice(-1);
    setOtp((o) => o.map((x, j) => (j === i ? d : x)));
    if (d && i < 3) refs.current[i + 1]?.focus();
  };
  return (
    <div className="login-page">
      <div className="login-card card card-pad stack gap-lg">
        <img src={`${import.meta.env.BASE_URL}images/logo.png`} alt="مكشكش" width="96" height="84" className="login-logo" />
        <div className="text-center stack gap-xs">
          <h1 className="h2">{step === 'phone' ? 'تسجيل الدخول' : 'اكتب كود التأكيد'}</h1>
          <p className="muted body-s">{step === 'phone' ? 'ادخل رقم موبايلك وهنبعتلك كود تأكيد' : <>بعتنا كود من 4 أرقام على <span className="ltr">{phone}</span></>}</p>
        </div>
        {step === 'phone' ? (
          <form className="stack gap-md" onSubmit={(e) => { e.preventDefault(); if (valid) { setStep('otp'); setSecs(45); } }}>
            <div className="field"><label htmlFor="l-phone">رقم الموبايل</label><input id="l-phone" className="input" dir="ltr" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01X XXXX XXXX" autoComplete="tel" /></div>
            <button type="submit" className="btn btn--primary btn--lg" disabled={!valid}>ابعت الكود</button>
          </form>
        ) : (
          <form className="stack gap-md" onSubmit={(e) => { e.preventDefault(); navigate('/account'); }}>
            <div className="otp-inputs" dir="ltr">
              {otp.map((d, i) => (
                <input key={i} ref={(el) => (refs.current[i] = el)} value={d} onChange={(e) => setDigit(i, e.target.value)} inputMode="numeric" maxLength={1} aria-label={`رقم ${i + 1}`} className="input otp-input" />
              ))}
            </div>
            <p className="caption text-center">{secs > 0 ? `إعادة إرسال الكود بعد 0:${String(secs).padStart(2, '0')}` : <button type="button" className="link-btn" onClick={() => setSecs(45)}>إعادة إرسال الكود</button>}</p>
            <button type="submit" className="btn btn--primary btn--lg" disabled={otp.some((x) => !x)}>تأكيد ودخول</button>
            <button type="button" className="btn btn--ghost" onClick={() => setStep('phone')}>غيّر الرقم</button>
          </form>
        )}
        <Notice tone="warning" icon="info">إرسال الكود محتاج ربط بخدمة SMS في الباك إند · الصفحة دي بتوضح الشكل بس</Notice>
        <Link to="/menu" className="btn btn--secondary">كمّل كضيف من غير حساب</Link>
      </div>
    </div>
  );
}

/* ---------------- Terms (placeholder) ---------------- */
export function Terms() {
  return (
    <div className="container page-pad narrow stack gap-lg">
      <h1 className="display-m">الشروط وسياسة الخصوصية</h1>
      <Notice tone="warning" icon="fileText">النص القانوني النهائي لازم يتكتب ويتراجع من صاحب المطعم قبل الإطلاق.</Notice>
      <div className="card card-pad stack gap-md body-m">
        <h2 className="h4">بياناتك</h2>
        <p className="muted">بنستخدم اسمك ورقمك وعنوانك عشان نوصلك الطلب ونكلمك بخصوصه بس.</p>
        <h2 className="h4">الإلغاء والاسترجاع</h2>
        <p className="muted">تقدر تلغي الطلب لحد ما المطعم يبدأ التحضير.</p>
      </div>
    </div>
  );
}

/* ---------------- 404 ---------------- */
export function NotFound() {
  return (
    <div className="container">
      <EmptyState icon="search" title="الصفحة دي مش موجودة" text="يمكن اللينك اتغير أو اتكتب غلط. ارجع للرئيسية أو شوف المنيو." action={<div className="row gap-md wrap"><Link to="/" className="btn btn--primary">الرئيسية</Link><Link to="/menu" className="btn btn--secondary">المنيو</Link></div>} />
    </div>
  );
}
