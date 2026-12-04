// =========================================================
// منيو مكشكش — الأسعار من المنيو الحقيقي (ج.م)
// الصور: صور مولّدة بالذكاء الاصطناعي للعرض — تتبدل بتصوير حقيقي.
// =========================================================

const IMG = (name) => `${import.meta.env.BASE_URL}images/food/${name}.webp`;

export const PHOTOS = {
  hero: IMG('hero-bucket-and-sandwich'),
  big: IMG('big-mokashkash'),
  onfire: IMG('mokashkash-on-fire'),
  dinner: IMG('dinner-box'),
  family: IMG('family-meal'),
  rizo: IMG('rizo-mokashkash'),
  wrap: IMG('wrap'),
  cheddar: IMG('cheddar-fries'),
  beef: IMG('beef-bacon-burger'),
  strips: IMG('strips-and-sauces'),
};

export const CATEGORIES = [
  { id: 'round', name: 'ساندوتش الراوند', icon: 'sandwich', image: PHOTOS.big },
  { id: 'beef', name: 'ساندوتش البيف', icon: 'burger', image: PHOTOS.beef },
  { id: 'meals', name: 'الوجبات', icon: 'box', image: PHOTOS.dinner },
  { id: 'family', name: 'العائلي', icon: 'users', image: PHOTOS.family },
  { id: 'wraps', name: 'الراب', icon: 'wrap', image: PHOTOS.wrap },
  { id: 'supreme', name: 'السوبريم', icon: 'flame', image: PHOTOS.onfire },
  { id: 'rizo', name: 'الريزو', icon: 'bowl', image: PHOTOS.rizo },
  { id: 'fries', name: 'البطاطس', icon: 'fries', image: PHOTOS.cheddar },
  { id: 'sandwiches', name: 'الساندويتشات', icon: 'sandwich', image: PHOTOS.strips },
  { id: 'extras', name: 'الإضافات', icon: 'plus', image: PHOTOS.strips },
  { id: 'sauces', name: 'الصوصات', icon: 'drop', image: PHOTOS.strips },
  { id: 'drinks', name: 'المشروبات', icon: 'cup', image: null },
];

// sizes: [{ id, label, price }]  — أول مقاس هو الافتراضي
const SD = (s, d) => [
  { id: 'S', label: 'سنجل', price: s },
  { id: 'D', label: 'دبل', price: d },
];
const ML = (m, l) => [
  { id: 'M', label: 'وسط (M)', price: m },
  { id: 'L', label: 'كبير (L)', price: l },
];
const FS = (f, s) => [
  { id: 'FR', label: 'عيش فرنساوي', price: f },
  { id: 'SY', label: 'عيش سوري', price: s },
];

export const PRODUCTS = [
  // ---- ساندوتش الراوند (S / D) ----
  { id: 'big-mokashkash', cat: 'round', name: 'بيج مكشكش', desc: 'صدور فيليه، تركي مدخن، خس، خيار مخلل وصوص مكشكش', sizes: SD(115, 150), image: PHOTOS.big, badge: 'best', options: 'sandwich' },
  { id: 'on-fire', cat: 'round', name: 'مكشكش أون فاير', desc: 'صدور فيليه، هالبينو، صوص شيدر وصوص سبايسي', sizes: SD(140, 180), image: PHOTOS.onfire, badge: 'featured', options: 'sandwich' },
  { id: 'chicken-bacon', cat: 'round', name: 'تشكن بيكون', desc: 'فيليه مقرمش مع بيكون', sizes: SD(130, 165), image: PHOTOS.beef, options: 'sandwich', soldOut: true },
  { id: 'mokashkash-pesti', cat: 'round', name: 'مكشكش بيستي', desc: 'فيليه مقرمش بصوص بيستو', sizes: SD(130, 170), image: PHOTOS.big, options: 'sandwich' },
  { id: 'mokashkash-ranch', cat: 'round', name: 'مكشكش رانش', desc: 'فيليه مقرمش وصوص رانش', sizes: SD(140, 175), image: PHOTOS.big, options: 'sandwich' },
  { id: 'chicken-crunchy', cat: 'round', name: 'تشكن كرانشي', desc: 'فيليه كرانشي وصوصات مكشكش', sizes: SD(130, 170), image: PHOTOS.strips, options: 'sandwich' },
  { id: 'grand-mokashkash', cat: 'round', name: 'جراند مكشكش', desc: 'الساندوتش الأكبر في المنيو', sizes: SD(155, 190), image: PHOTOS.hero, badge: 'new', options: 'sandwich' },

  // ---- ساندوتش البيف (S / D) ----
  { id: 'classic-burger', cat: 'beef', name: 'برجر كلاسيك', desc: 'بيف برجر بالخضار والصوص', sizes: SD(120, 150), image: PHOTOS.beef, options: 'sandwich' },
  { id: 'bacon-burger', cat: 'beef', name: 'برجر بيكون', desc: 'بيف برجر وقطعة بيف بيكون', sizes: SD(145, 160), image: PHOTOS.beef, badge: 'best', options: 'sandwich' },
  { id: 'beef-jalapeno', cat: 'beef', name: 'بيف هالبينو', desc: 'بيف برجر بالهالبينو', sizes: SD(135, 165), image: PHOTOS.beef, options: 'sandwich' },
  { id: 'cheese-beef', cat: 'beef', name: 'اتشيز بيف', desc: 'بيف برجر بالجبنة الشيدر', sizes: SD(145, 175), image: PHOTOS.beef, options: 'sandwich' },

  // ---- الوجبات ----
  { id: 'snack-box', cat: 'meals', name: 'سناك بوكس', desc: '2 قطعة بروست، كلوسلو، خبز وبطاطس', sizes: [{ id: 'U', label: 'وجبة', price: 120 }], image: PHOTOS.dinner, options: 'meal' },
  { id: 'dinner-box', cat: 'meals', name: 'دينر بوكس', desc: '3 قطع بروست، كلوسلو، خبز وبطاطس', sizes: [{ id: 'U', label: 'وجبة', price: 165 }], image: PHOTOS.dinner, badge: 'best', options: 'meal' },
  { id: 'super-dinner', cat: 'meals', name: 'سوبر دينر', desc: '4 قطع بروست، كلوسلو، خبز، بطاطس وريزو', sizes: [{ id: 'U', label: 'وجبة', price: 215 }], image: PHOTOS.dinner, options: 'meal' },

  // ---- العائلي ----
  { id: 'family-8', cat: 'family', name: 'عائلي 8 قطع', desc: 'وجبة عائلية 8 قطع بروست', sizes: [{ id: 'U', label: '8 قطع', price: 440 }], image: PHOTOS.family, options: 'meal' },
  { id: 'family-12', cat: 'family', name: 'عائلي 12 قطعة', desc: 'وجبة عائلية 12 قطعة بروست', sizes: [{ id: 'U', label: '12 قطعة', price: 605 }], image: PHOTOS.family, badge: 'featured', options: 'meal' },
  { id: 'family-15', cat: 'family', name: 'عائلي 15 قطعة', desc: 'وجبة عائلية 15 قطعة بروست', sizes: [{ id: 'U', label: '15 قطعة', price: 750 }], image: PHOTOS.family, options: 'meal' },

  // ---- الراب ----
  { id: 'wrap-classic', cat: 'wraps', name: 'راب كلاسيك', desc: 'راب استربس بصوص مكشكش', sizes: [{ id: 'U', label: 'راب', price: 105 }], image: PHOTOS.wrap, options: 'sandwich' },
  { id: 'wrap-spicy', cat: 'wraps', name: 'راب سبايسي', desc: 'راب استربس بالصوص السبايسي', sizes: [{ id: 'U', label: 'راب', price: 105 }], image: PHOTOS.wrap, options: 'sandwich' },
  { id: 'wrap-ranch', cat: 'wraps', name: 'راب رانش', desc: 'راب استربس بصوص الرانش', sizes: [{ id: 'U', label: 'راب', price: 105 }], image: PHOTOS.wrap, options: 'sandwich' },

  // ---- السوبريم ----
  { id: 'supreme-onfire', cat: 'supreme', name: 'سوبريم أون فاير', desc: 'سوبريم بصوصات أون فاير الحارة', sizes: [{ id: 'U', label: 'سوبريم', price: 130 }], image: PHOTOS.onfire, options: 'sandwich' },
  { id: 'supreme-ranch', cat: 'supreme', name: 'سوبريم رانش', desc: 'سوبريم بصوص الرانش', sizes: [{ id: 'U', label: 'سوبريم', price: 140 }], image: PHOTOS.onfire, options: 'sandwich' },
  { id: 'supreme-big', cat: 'supreme', name: 'سوبريم بيج', desc: 'سوبريم بيج مكشكش', sizes: [{ id: 'U', label: 'سوبريم', price: 160 }], image: PHOTOS.onfire, options: 'sandwich' },

  // ---- الريزو (M / L) ----
  { id: 'rizo-classic', cat: 'rizo', name: 'ريزو كلاسيك', desc: 'أرز متبل بقطع استربس', sizes: ML(70, 90), image: PHOTOS.rizo, options: 'side' },
  { id: 'rizo-sweet-chili', cat: 'rizo', name: 'ريزو سويت شيلي', desc: 'أرز متبل بقطع استربس وصوص سويت شيلي', sizes: ML(65, 90), image: PHOTOS.rizo, options: 'side' },
  { id: 'rizo-mokashkash', cat: 'rizo', name: 'ريزو مكشكش', desc: 'أرز متبل بقطع استربس وصوص مكشكش', sizes: ML(80, 90), image: PHOTOS.rizo, badge: 'best', options: 'side' },

  // ---- البطاطس ----
  { id: 'fries-small', cat: 'fries', name: 'بطاطس صغير', desc: 'بطاطس مقرمشة بتوابل مكشكش', sizes: [{ id: 'U', label: 'صغير', price: 20 }], image: PHOTOS.cheddar, options: 'side' },
  { id: 'fries-large', cat: 'fries', name: 'بطاطس كبير', desc: 'بطاطس مقرمشة بتوابل مكشكش', sizes: [{ id: 'U', label: 'كبير', price: 35 }], image: PHOTOS.cheddar, options: 'side' },
  { id: 'fries-cheddar', cat: 'fries', name: 'بطاطس شيدر', desc: 'كابا بطاطس كبير · توابل مكشكش · صوص شيدر', sizes: [{ id: 'U', label: 'شيدر', price: 45 }], image: PHOTOS.cheddar, badge: 'best', options: 'side' },
  { id: 'fries-bbq', cat: 'fries', name: 'بطاطس باربكيو', desc: 'بطاطس بصوص الباربكيو', sizes: [{ id: 'U', label: 'باربكيو', price: 75 }], image: PHOTOS.cheddar, options: 'side' },
  { id: 'fries-sweet-chili', cat: 'fries', name: 'بطاطس سويت شيلي', desc: 'بطاطس بصوص السويت شيلي', sizes: [{ id: 'U', label: 'سويت شيلي', price: 75 }], image: PHOTOS.cheddar, options: 'side' },
  { id: 'fries-dynamite', cat: 'fries', name: 'بطاطس ديناميت مكشكش', desc: 'بطاطس بقطع استربس وصوص ديناميت', sizes: [{ id: 'U', label: 'ديناميت', price: 90 }], image: PHOTOS.cheddar, badge: 'new', options: 'side' },

  // ---- الساندويتشات (فرنساوي / سوري) ----
  { id: 'sw-fries', cat: 'sandwiches', name: 'ساندوتش بطاطس', desc: 'بطاطس مقرمشة وصوص', sizes: FS(40, 45), image: PHOTOS.strips },
  { id: 'sw-mozzarella', cat: 'sandwiches', name: 'ساندوتش موتزريلا', desc: 'صوابع موتزريلا مقرمشة', sizes: FS(50, 55), image: PHOTOS.strips },
  { id: 'sw-strips', cat: 'sandwiches', name: 'ساندوتش استربس', desc: 'قطع استربس مقرمشة وصوص مكشكش', sizes: FS(60, 65), image: PHOTOS.strips },
  { id: 'sw-strips-xl', cat: 'sandwiches', name: 'ساندوتش استربس كبير', desc: 'قطع استربس أكتر', sizes: [{ id: 'U', label: 'كبير', price: 75 }], image: PHOTOS.strips },

  // ---- الإضافات ----
  ...[
    ['coleslaw-s', 'كلوسلو صغير', 15], ['coleslaw-l', 'كلوسلو كبير', 35], ['onion-rings', 'حلقات بصل', 25],
    ['mozz-sticks', 'صوابع موتزريلا', 25], ['broast-piece', 'قطعة بروست', 60], ['strips-piece', 'قطعة استربس', 30],
    ['kaiser-bread', 'عيش كيزر', 5], ['swap-piece', 'تبديل قطعة', 30], ['jalapeno', 'هالبينو', 7], ['pickles', 'خيار مخلل', 7],
  ].map(([id, name, price]) => ({ id, cat: 'extras', name, desc: 'إضافة', sizes: [{ id: 'U', label: name, price }], image: null })),

  // ---- الصوصات (M / L) ----
  ...[
    ['sauce-cheddar', 'صوص شيدر', 20, 40], ['sauce-mk-cold', 'مكشكش بارد', 20, 35], ['sauce-spicy', 'سبايسي', 15, 30],
    ['sauce-garlic', 'تومية', 10, 20], ['sauce-garlic-spicy', 'تومية سبايسي', 15, 25], ['sauce-texas', 'تكساس', 15, 25],
    ['sauce-sweet-chili', 'سويت شيلي', 15, 25], ['sauce-ranch', 'رانش', 15, 25], ['sauce-thousand', 'ثاوزند', 10, 20],
    ['sauce-bbq', 'باربكيو', 15, 25],
  ].map(([id, name, m, l]) => ({ id, cat: 'sauces', name, desc: 'صوص', sizes: [{ id: 'M', label: 'M', price: m }, { id: 'L', label: 'L', price: l }], image: null })),

  // ---- المشروبات ----
  { id: 'ice', cat: 'drinks', name: 'ثلج', desc: 'مشروب', sizes: [{ id: 'U', label: 'ثلج', price: 10 }], image: null },
  { id: 'v-cola', cat: 'drinks', name: 'V Cola', desc: 'مشروب غازي', sizes: [{ id: 'U', label: 'كانز', price: 20 }], image: null },
  { id: 'pepsi-15', cat: 'drinks', name: 'بيبسي 1.5 لتر', desc: 'مشروب غازي', sizes: [{ id: 'U', label: '1.5 لتر', price: 45 }], image: null },
  { id: 'water-s', cat: 'drinks', name: 'مياه صغيرة', desc: 'مياه معدنية', sizes: [{ id: 'U', label: 'صغيرة', price: 10 }], image: null },
];

// إضافات/صوصات/مشروبات بتظهر كخيارات داخل صفحة المنتج
export const OPTION_GROUPS = {
  extras: PRODUCTS.filter((p) => ['onion-rings', 'mozz-sticks', 'jalapeno', 'pickles', 'strips-piece'].includes(p.id))
    .map((p) => ({ id: p.id, label: p.name, price: p.sizes[0].price })),
  sauces: PRODUCTS.filter((p) => ['sauce-cheddar', 'sauce-mk-cold', 'sauce-spicy', 'sauce-garlic', 'sauce-ranch', 'sauce-bbq'].includes(p.id))
    .map((p) => ({ id: p.id, label: `${p.name} (M)`, price: p.sizes[0].price })),
  drinks: [{ id: 'none', label: 'من غير مشروب', price: 0 }].concat(
    PRODUCTS.filter((p) => p.cat === 'drinks').map((p) => ({ id: p.id, label: p.name, price: p.sizes[0].price })),
  ),
};

export const getProduct = (id) => PRODUCTS.find((p) => p.id === id);
export const byCategory = (cat) => PRODUCTS.filter((p) => p.cat === cat);
export const basePrice = (p) => Math.min(...p.sizes.map((s) => s.price));
export const BEST_SELLERS = PRODUCTS.filter((p) => p.badge === 'best');

export const BADGES = {
  best: { label: 'الأكثر طلبًا', cls: 'badge--best', icon: 'flame' },
  new: { label: 'جديد', cls: 'badge--new', icon: 'sparkle' },
  featured: { label: 'مميز', cls: 'badge--featured', icon: 'star' },
};
