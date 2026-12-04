// بيانات المطعم الحقيقية + إعدادات لازم صاحب المطعم يحددها
export const RESTAURANT = {
  name: 'مكشكش',
  nameEn: 'Mokashkash',
  tagline: 'بروست مقرمش وساندوتشات بصوصات مكشكش',
  branch: {
    name: 'فرع ريست مول',
    address: 'ريست مول – طوخ طنبشا، أمام جامعة المنوفية الأهلية، بركة السبع',
    short: 'ريست مول – طوخ طنبشا، بركة السبع',
    mapsQuery: 'ريست مول طوخ طنبشا بركة السبع',
  },
  phones: ['010 35 00 35 76', '010 35 10 46 51'],
  whatsapp: '201035003576',
  social: { facebook: '#', instagram: '#', tiktok: '#' },
};

// ⚠️ إعدادات تجريبية — لازم تتحدد من لوحة التحكم (الإعدادات) قبل الإطلاق
export const SETTINGS = {
  deliveryFee: 20, // رقم تجريبي — الرسوم الحقيقية حسب المنطقة يحددها صاحب المطعم
  deliveryFeeIsDemo: true,
  minOrder: null, // لم يُحدد بعد
  openingHours: null, // لم تُحدد بعد — تظهر "تتحدد قريبًا"
  orderingOpen: true,
  etaMinutes: [40, 50],
  deliveryZones: ['بركة السبع', 'طوخ طنبشا', 'شبين الكوم'], // تجريبي
  payments: {
    cash: { enabled: true, label: 'كاش عند الاستلام' },
    wallet: { enabled: false, label: 'محفظة إلكترونية / InstaPay', note: 'قريبًا' },
    card: { enabled: false, label: 'بطاقة بنكية', note: 'قريبًا' },
  },
};

export const currency = (n) => `${Number(n).toLocaleString('en-US')} ج.م`;
