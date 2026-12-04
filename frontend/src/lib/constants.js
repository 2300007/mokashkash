// ثوابت مشتركة بين الموقع ولوحة التحكم
export const ORDER_STATUSES = {
  pending: { label: 'قيد الانتظار', cls: 'status--pending' },
  confirmed: { label: 'مؤكد', cls: 'status--confirmed' },
  preparing: { label: 'جاري التحضير', cls: 'status--preparing' },
  ready: { label: 'جاهز', cls: 'status--ready' },
  out: { label: 'في الطريق', cls: 'status--out' },
  delivered: { label: 'تم التسليم', cls: 'status--delivered' },
  cancelled: { label: 'ملغي', cls: 'status--cancelled' },
};

export const BADGES = {
  best: { label: 'الأكثر طلبًا', cls: 'badge--best', icon: 'flame' },
  new: { label: 'جديد', cls: 'badge--new', icon: 'sparkle' },
  featured: { label: 'مميز', cls: 'badge--featured', icon: 'star' },
};

export const PHONE_RE = /^01[0125][0-9]{8}$/;
export const normPhone = (p) => String(p || '').replace(/[\s-]/g, '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
export const basePrice = (p) => Math.min(...p.sizes.map((s) => s.price));
export const currency = (n) => `${Number(n || 0).toLocaleString('en-US')} ج.م`;
export const telHref = (p) => `tel:${String(p).replace(/\s/g, '')}`;

const TZ = 'Africa/Cairo';
export const fmtTime = (iso) => (iso ? new Date(iso).toLocaleTimeString('ar-EG-u-nu-latn', { hour: 'numeric', minute: '2-digit', timeZone: TZ }) : '—');
export const fmtDateTime = (iso) => (iso ? new Date(iso).toLocaleString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: TZ }) : '—');
export const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ }) : '—');
export const ago = (iso) => {
  if (!iso) return '—';
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return 'دلوقتي';
  if (m < 60) return `من ${m} د`;
  const h = Math.round(m / 60);
  if (h < 24) return `من ${h} ساعة`;
  return fmtDate(iso);
};
export const maskPhone = (p) => String(p || '').replace(/^(\d{3})\d{5}(\d{3})$/, '$1•••••$2');
