// =========================================================
// ⚠️ بيانات تجريبية (DEMO) — للعرض فقط
// أرقام الطلبات والعملاء والتقارير والتقييمات هنا مش حقيقية.
// لما يتربط الباك إند، الملف ده يتشال وتيجي البيانات من الـ API.
// =========================================================

export const ORDER_STATUSES = {
  pending: { label: 'قيد الانتظار', cls: 'status--pending' },
  confirmed: { label: 'مؤكد', cls: 'status--confirmed' },
  preparing: { label: 'جاري التحضير', cls: 'status--preparing' },
  ready: { label: 'جاهز', cls: 'status--ready' },
  out: { label: 'في الطريق', cls: 'status--out' },
  delivered: { label: 'تم التوصيل', cls: 'status--delivered' },
  cancelled: { label: 'ملغي', cls: 'status--cancelled' },
};

// الطلب الرئيسي في كل الشاشات: #MK-2048 — بيج مكشكش (دبل) + بطاطس شيدر = 260 ج.م
export const DEMO_ORDERS = [
  { id: 'MK-2051', customer: 'منى حسن', phone: '010•••••412', type: 'delivery', items: [['وجبة 12 قطعة', 1]], total: 625, pay: 'كاش', status: 'preparing', time: '7:52 م', ago: 6, area: 'بركة السبع' },
  { id: 'MK-2050', customer: 'يوسف عادل', phone: '011•••••903', type: 'delivery', items: [['بيج مكشكش (سنجل)', 1], ['ريزو مكشكش (M)', 1]], total: 255, pay: 'كاش', status: 'pending', time: '7:56 م', ago: 0, area: 'طوخ طنبشا' },
  { id: 'MK-2049', customer: 'هبة سمير', phone: '012•••••118', type: 'pickup', items: [['وجبة 8 قطع', 1]], total: 440, pay: 'كاش', status: 'pending', time: '7:55 م', ago: 1, area: '—' },
  { id: 'MK-2048', customer: 'محمد أحمد', phone: '010•••••678', type: 'delivery', items: [['بيج مكشكش (دبل)', 1, 'حلقات بصل · صوص شيدر (M)'], ['بطاطس شيدر', 1]], total: 260, pay: 'كاش', status: 'preparing', time: '7:42 م', ago: 14, late: true, area: 'بركة السبع' },
  { id: 'MK-2047', customer: 'سارة علي', phone: '015•••••227', type: 'delivery', items: [['وجبة 12 قطعة', 1]], total: 625, pay: 'كاش', status: 'out', time: '7:30 م', ago: 27, area: 'شبين الكوم' },
  { id: 'MK-2046', customer: 'أحمد محمود', phone: '010•••••678', type: 'delivery', items: [['مكشكش أون فاير (سنجل)', 2, '+ هالبينو زيادة'], ['ريزو مكشكش (L)', 1]], total: 390, pay: 'كاش', status: 'pending', time: '7:52 م', ago: 3, area: 'بركة السبع', note: 'من غير خيار مخلل في الساندوتشات' },
  { id: 'MK-2045', customer: 'كريم مصطفى', phone: '011•••••350', type: 'pickup', items: [['سناك بوكس', 1], ['V Cola', 1]], total: 140, pay: 'كاش', status: 'ready', time: '7:40 م', ago: 3, area: '—' },
  { id: 'MK-2044', customer: 'نورهان صلاح', phone: '012•••••771', type: 'delivery', items: [['دينر بوكس', 2]], total: 350, pay: 'كاش', status: 'delivered', time: '7:05 م', ago: 50, area: 'بركة السبع' },
  { id: 'MK-2040', customer: 'عمر خالد', phone: '010•••••045', type: 'delivery', items: [['برجر بيكون (دبل)', 1]], total: 180, pay: 'كاش', status: 'cancelled', time: '6:40 م', ago: 75, area: 'طوخ طنبشا' },
];

export const DEMO_ACCOUNT = {
  name: 'محمد أحمد',
  phone: '01X XXXX XXXX',
  points: 320,
  nextReward: { points: 500, label: 'وجبة سناك بوكس مجانًا' },
  addresses: [
    { id: 1, label: 'البيت', text: 'بركة السبع · شارع الجمهورية، عمارة 5، الدور 3 · شقة 7', landmark: 'جنب صيدلية الشفاء' },
    { id: 2, label: 'الشغل', text: 'طوخ طنبشا · ريست مول', landmark: '' },
  ],
  orders: [
    { id: 'MK-2048', date: 'اليوم · 7:42 م', status: 'preparing', items: 'بيج مكشكش (دبل) × 1 · بطاطس شيدر × 1', total: 260 },
    { id: 'MK-1995', date: '3 ديسمبر · 9:10 م', status: 'delivered', items: 'وجبة 12 قطعة', total: 605 },
    { id: 'MK-1932', date: '28 نوفمبر · 2:30 م', status: 'delivered', items: 'برجر بيكون × 2، ريزو مكشكش', total: 370 },
    { id: 'MK-1880', date: '20 نوفمبر · 8:05 م', status: 'cancelled', items: 'بيج مكشكش', total: 115 },
  ],
};

export const DEMO_COUPONS = [
  { code: 'MOKA10', type: 'percent', value: 10, min: 200, uses: 48, limit: 200, ends: '31 ديسمبر', active: true, desc: 'خصم 10% على الطلبات فوق 200 ج.م' },
  { code: 'FAMILY50', type: 'fixed', value: 50, min: 600, uses: 12, limit: 100, ends: '15 يناير', active: true, desc: '50 ج.م خصم على العائلي 12 و15 قطعة' },
  { code: 'FREEFRIES', type: 'item', value: 0, min: 150, uses: 0, limit: 50, ends: '—', active: false, desc: 'بطاطس صغير هدية مع أي ساندوتش دبل' },
];

export const DEMO_KPIS = [
  { title: 'مبيعات النهارده', value: '18,450 ج.م', delta: '+12%', up: true, icon: 'wallet' },
  { title: 'عدد الطلبات', value: '74', delta: '+8%', up: true, icon: 'receipt' },
  { title: 'متوسط قيمة الطلب', value: '249 ج.م', delta: '+3%', up: true, icon: 'chart' },
  { title: 'متوسط وقت التحضير', value: '14 د', delta: '-2 د', up: true, icon: 'clock' },
];

export const DEMO_SALES_BY_HOUR = [
  ['12م', 4], ['1م', 7], ['2م', 9], ['3م', 6], ['4م', 5], ['5م', 8], ['6م', 11], ['7م', 14], ['8م', 16], ['9م', 13], ['10م', 9], ['11م', 5],
];

export const DEMO_TOP_ITEMS = [
  ['بيج مكشكش', 112, 14280], ['دينر بوكس', 64, 10560], ['بطاطس شيدر', 98, 4410], ['مكشكش أون فاير', 41, 6270], ['ريزو مكشكش', 52, 4420],
];

export const DEMO_CUSTOMERS = [
  { name: 'محمد أحمد', phone: '010•••••678', orders: 7, spent: 2140, last: 'اليوم', points: 320, tag: 'متكرر' },
  { name: 'سارة علي', phone: '015•••••227', orders: 12, spent: 5310, last: 'اليوم', points: 0, tag: 'VIP' },
  { name: 'هبة سمير', phone: '012•••••118', orders: 3, spent: 980, last: 'اليوم', points: 0, tag: 'جديد' },
  { name: 'كريم مصطفى', phone: '011•••••350', orders: 5, spent: 1220, last: 'امبارح', points: 0, tag: 'متكرر' },
  { name: 'نورهان صلاح', phone: '012•••••771', orders: 9, spent: 3105, last: '2 ديسمبر', points: 0, tag: 'متكرر' },
];

// تقييمات تجريبية للوحة التحكم فقط — مش بتظهر في الموقع العام
export const DEMO_REVIEWS = [
  { id: 1, customer: 'كريم م.', order: 'MK-1932', restaurant: 4, delivery: 2, products: [['برجر بيكون', 5], ['ريزو مكشكش', 4]], text: 'الأكل ممتاز بس التوصيل اتأخر شوية.', status: 'pending', date: '28 نوفمبر' },
  { id: 2, customer: 'سارة ع.', order: 'MK-1995', restaurant: 5, delivery: 5, products: [['وجبة 12 قطعة', 5]], text: 'البروست مقرمش جدًا والصوصات تحفة.', status: 'published', date: '3 ديسمبر' },
  { id: 3, customer: 'نورهان ص.', order: 'MK-1880', restaurant: 3, delivery: 4, products: [['بيج مكشكش', 3]], text: 'كويس بس محتاج صوص أكتر.', status: 'hidden', date: '20 نوفمبر' },
];

export const DEMO_DRIVERS = [
  { name: 'أحمد سعيد', phone: '010•••••221', status: 'out', orders: ['MK-2047'], today: 9 },
  { name: 'محمود فتحي', phone: '011•••••784', status: 'available', orders: [], today: 7 },
  { name: 'إسلام رضا', phone: '012•••••509', status: 'off', orders: [], today: 0 },
];

export const DEMO_INVENTORY = [
  { item: 'صدور فيليه', unit: 'كجم', qty: 18, min: 10, status: 'ok' },
  { item: 'بروست (قطع)', unit: 'قطعة', qty: 64, min: 80, status: 'low' },
  { item: 'عيش راوند', unit: 'رغيف', qty: 120, min: 60, status: 'ok' },
  { item: 'بطاطس', unit: 'كجم', qty: 6, min: 15, status: 'low' },
  { item: 'صوص شيدر', unit: 'لتر', qty: 0, min: 4, status: 'out' },
  { item: 'بيف برجر', unit: 'قطعة', qty: 42, min: 30, status: 'ok' },
  { item: 'جبنة موتزريلا', unit: 'كجم', qty: 3, min: 3, status: 'low' },
];

export const DEMO_STAFF = [
  { name: 'محمود', role: 'Super Admin', email: 'owner@…', active: true, last: 'دلوقتي' },
  { name: 'علا', role: 'مدير فرع', email: 'manager@…', active: true, last: 'من ساعة' },
  { name: 'حسن', role: 'كاشير', email: 'cashier@…', active: true, last: 'من 10 د' },
  { name: 'شيف رامي', role: 'مطبخ', email: 'kitchen@…', active: true, last: 'دلوقتي' },
  { name: 'أحمد سعيد', role: 'مندوب', email: 'driver1@…', active: true, last: 'من 5 د' },
];

export const ROLES = ['Super Admin', 'مدير فرع', 'كاشير', 'مطبخ', 'مندوب'];
export const PERMISSIONS = [
  ['الطلبات', [1, 1, 1, 1, 1]],
  ['المنتجات والأقسام', [1, 1, 0, 0, 0]],
  ['العروض والكوبونات', [1, 1, 0, 0, 0]],
  ['العملاء', [1, 1, 1, 0, 0]],
  ['التقارير', [1, 1, 0, 0, 0]],
  ['الإعدادات', [1, 0, 0, 0, 0]],
  ['الموظفين والصلاحيات', [1, 0, 0, 0, 0]],
];

export const DEMO_NOTIFICATIONS = [
  { type: 'order', title: 'طلب جديد #MK-2049', body: 'هبة سمير · استلام من الفرع · 440 ج.م', time: 'من دقيقة', unread: true },
  { type: 'stock', title: 'صوص شيدر خلص من المخزون', body: 'الأصناف اللي بتستخدمه اتعلّمت "غير متاح" تلقائيًا', time: 'من 12 د', unread: true },
  { type: 'review', title: 'تقييم محتاج مراجعة', body: 'طلب #MK-1932 · 2 نجمة للتوصيل', time: 'من ساعة', unread: true },
  { type: 'delivered', title: 'الطلب #MK-2041 اتسلم', body: 'المندوب أحمد سعيد', time: 'من ساعتين', unread: false },
  { type: 'cancel', title: 'طلب اتلغى #MK-2040', body: 'السبب: العميل طلب الإلغاء', time: 'من 3 ساعات', unread: false },
];

export const DEMO_LOGS = [
  ['دلوقتي', 'محمود', 'Super Admin', 'غيّر حالة #MK-2047 إلى "خرج للتوصيل"', 'orders'],
  ['من 10 د', 'علا', 'مدير فرع', 'علّمت "تشكن بيكون" غير متاح', 'products'],
  ['من 25 د', 'حسن', 'كاشير', 'أكّد الطلب #MK-2046', 'orders'],
  ['من ساعة', 'محمود', 'Super Admin', 'عدّل كوبون MOKA10 (الحد الأدنى 200 ج.م)', 'offers'],
  ['من ساعتين', 'علا', 'مدير فرع', 'أخفت تقييم على الطلب #MK-1880', 'reviews'],
  ['امبارح', 'محمود', 'Super Admin', 'أضاف موظف جديد: شيف رامي (مطبخ)', 'staff'],
];
