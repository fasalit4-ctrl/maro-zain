import type { OpenState } from '../hours';
import { CITY } from '../site';

const DAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

/** Arabic number agreement: 1 → واحد, 2 → المثنى, 3–10 → الجمع, 11+ → التمييز المفرد المنصوب. */
function count(n: number, one: string, two: string, few: string, many: string) {
  if (n === 1) return one;
  if (n === 2) return two;
  if (n <= 10) return `${n} ${few}`;
  return `${n} ${many}`;
}

const itemCount = (n: number) => count(n, 'عنصر واحد', 'عنصران', 'عناصر', 'عنصرًا');

/**
 * Modern Standard Arabic copy (العربية الفصحى). French mirrors this shape exactly (see fr.ts),
 * so a missing or extra key is a type error.
 */
export const ar = {
  meta: {
    title: `Marouzine — مارو زين | مطبخ إفريقي وكبسة · ${CITY.label}`,
  },
  lang: {
    group: 'لغة الموقع',
  },
  a11y: {
    skipToMenu: 'تخطَّ إلى القائمة',
  },
  quickWa: 'السلام عليكم، أودّ تقديم طلب من مارو زين 🍽️',
  itemCount,
  phones: {
    primary: 'الخط الرئيسي',
    secondary: 'الخط الثاني',
  },
  days: DAYS,
  status: {
    open: 'مفتوح الآن',
    closingSoon: 'يغلق قريبًا',
    closedNow: 'مغلق الآن',
    closed: 'مغلق',
    detail(state: OpenState): string {
      switch (state.kind) {
        case 'open':
          return `مفتوح حتى ${state.until}`;
        case 'closing':
          return `يغلق بعد ${count(state.minutesLeft, 'دقيقة واحدة', 'دقيقتين', 'دقائق', 'دقيقة')}`;
        case 'opens-today':
          return `يفتح اليوم على الساعة ${state.at}`;
        case 'opens-later':
          return state.tomorrow ? `يفتح غدًا على الساعة ${state.at}` : `يفتح يوم ${DAYS[state.day]} على الساعة ${state.at}`;
        case 'closed':
          return '';
      }
    },
  },
  nav: {
    label: 'التنقل الرئيسي',
    home: 'مارو زين — العودة إلى الأعلى',
    links: { menu: 'القائمة', hours: 'أوقات العمل', location: 'الموقع' },
    whatsapp: 'واتساب',
    cart: (n: number) => (n ? `عرض الطلب — ${itemCount(n)}` : 'عرض الطلب — السلة فارغة'),
  },
  hero: {
    sectionLabel: 'قصة الطبق',
    canvasLabel: 'طبق مارو والحوت يتكوّن أمامك مع كأس عصير بيصام بارد أثناء التمرير',
    badge: 'مطبخ إفريقي أصيل',
    reviews: (n: number) => `(${count(n, 'تقييم واحد', 'تقييمان', 'تقييمات', 'تقييمًا')} على Google)`,
    doorstep: 'توصيل حتى باب منزلك',
    scroll: 'مرّر للاكتشاف',
    fish: {
      eyebrow: 'مارو والحوت',
      eyebrowAlt: 'Riz au poisson',
      title: 'أرز متبّل بعناية وسمك طازج',
      body: 'أرز مارو مطهو على نار هادئة في مرق السمك والتوابل الإفريقية، مع الجزر والباذنجان والملفوف والفلفل الحار.',
      chips: ['نار هادئة', 'توابل إفريقية', 'خضر طازجة'],
    },
    bissam: {
      eyebrow: 'بيصام',
      eyebrowAlt: 'Jus Bissam',
      title: 'انتعاش عصير البيصام الطبيعي',
      bodyBefore: 'كركديه طبيعي 100%، بارد بالثلج والليمون. يُقدَّم مجانًا مع أغلب الوجبات، أو منفردًا بـ',
      bodyAfter: '.',
      natural: '100% طبيعي',
      iced: 'بارد بالثلج',
    },
    order: {
      eyebrow: 'اطلب بسهولة',
      title: 'اطلب الآن عبر واتساب',
      subtitle: `توصيل سريع حتى باب منزلك في ${CITY.ar}`,
      browse: 'تصفح القائمة واطلب',
      whatsapp: 'واتساب مباشرة',
      schedule: 'من الثلاثاء إلى الأحد',
      closedDay: 'الإثنين مغلق',
    },
    preparing: 'جارٍ تحضير الطبق…',
  },
  menu: {
    badge: 'القائمة',
    badgeAlt: 'La carte',
    title: 'اختر طبقك… ونوصله إلى باب منزلك',
    highlight: ['طبقك…'],
    intro: 'أطباق إفريقية أصيلة وكبسة بالأرز البسمتي، مع عصير بيصام طبيعي. اضغط على + لإضافة الطبق إلى طلبك، ثم أرسله إلينا عبر واتساب.',
    categoriesLabel: 'أصناف القائمة',
    searchLabel: 'ابحث في القائمة',
    searchPlaceholder: 'ابحث: مارو، كبسة، Bissam…',
    clearSearch: 'مسح البحث',
    quickFilter: 'تصفية سريعة:',
    results: (n: number) => (n ? `عدد الأطباق المعروضة: ${n}` : 'لا توجد أطباق مطابقة'),
    emptyTitle: 'لم نجد أي طبق مطابق لبحثك',
    emptyBody: 'جرّب كلمة أخرى مثل «مارو» أو «كبسة»، أو اعرض جميع الأطباق.',
    showAll: 'عرض جميع الأطباق',
    deliveryBefore: 'التوصيل مجاني مع الوجبات اللي فيها «توصيل مجاني»، و',
    deliveryAfter: `لباقي الطلبات داخل ${CITY.ar}.`,
  },
  dish: {
    choosePortion: 'اختر الحصة',
    phoneConfirm: 'يُفضَّل التأكيد بالهاتف:',
    freeDelivery: 'التوصيل مجاني',
    deliveryFee: 'للتوصيل',
    add: (name: string, portion: string, price: number, qty: number) =>
      `أضف ${name} (${portion}، ${price} درهم) إلى الطلب${qty ? ` — الكمية في الطلب: ${qty}` : ''}`,
    added: (name: string, portion: string, price: string) => `تمت إضافة ${name} (${portion}) — ${price}`,
  },
  summary: {
    view: 'عرض الطلب',
    empty: 'سلتك فارغة',
    hint: 'اضغط + لإضافة طبق',
    freeDelivery: 'التوصيل مجاني',
    deliveryFee: 'للتوصيل',
    pickup: 'استلام من المطعم',
    call: (phone: string) => `اتصل بالمطعم ${phone}`,
    whatsapp: 'راسلنا على واتساب',
  },
  drawer: {
    title: 'طلبك',
    close: 'إغلاق',
    items: 'الأطباق المختارة',
    remove: (name: string) => `حذف ${name} من الطلب`,
    quantity: (name: string) => `كمية ${name}`,
    increase: 'زيادة واحد',
    decrease: 'إنقاص واحد',
    removeOne: 'حذف من الطلب',
    serviceMode: 'طريقة الاستلام',
    delivery: 'توصيل',
    deliveryHint: 'إلى باب منزلك',
    takeaway: 'استلام',
    takeawayHint: 'من المطعم',
    customer: 'معلومات الزبون',
    name: 'الاسم',
    namePlaceholder: 'الاسم الكامل',
    phone: 'رقم الهاتف',
    address: 'العنوان / الحي',
    addressPlaceholder: 'مثال: حي العودة، قرب المسجد…',
    addressHint: `التوصيل داخل ${CITY.ar}.`,
    pickupTitle: 'الاستلام من المطعم',
    openMaps: 'فتح في خرائط Google',
    notes: 'ملاحظات',
    notesPlaceholder: 'مثال: بدون بصل، الصلصة على الجانب…',
    optional: '(اختياري)',
    sendTo: 'أرسل الطلب إلى',
    closedNotice: (detail: string) => `المطعم مغلق الآن${detail ? ` (${detail})` : ''}. يمكنك إرسال طلبك، وسنؤكده معك عند فتح المطعم.`,
    subtotal: 'المجموع الفرعي',
    deliveryRow: 'التوصيل',
    pickup: 'استلام من المطعم',
    free: 'مجاني',
    freeHint: 'يصبح التوصيل مجانيًا عند إضافة وجبة تحمل «توصيل مجاني».',
    total: 'المجموع',
    sending: 'جارٍ تجهيز الطلب…',
    send: 'إرسال الطلب عبر واتساب',
    sendHint: 'سيُفتح واتساب والطلب مكتوب جاهزًا — اضغط «إرسال» فقط.',
    fixErrors: 'يرجى تصحيح المعلومات المشار إليها قبل الإرسال.',
    errors: {
      name: 'اكتب اسمك لنعرف صاحب الطلب.',
      phone: 'رقم الهاتف غير صحيح — مثال: 06 12 34 56 78',
      address: 'اكتب الحي أو العنوان لنوصل إليك الطلب.',
    },
    successTitle: 'طلبك جاهز على واتساب!',
    successTotal: 'المجموع',
    successBefore: 'أكمل الإرسال على واتساب إلى الرقم',
    successAfter: '، وسنؤكد طلبك معك في أقرب وقت.',
    reopen: 'فتح واتساب مرة أخرى',
    backToMenu: 'العودة إلى القائمة',
    emptyTitle: 'سلتك فارغة',
    emptyBody: 'اختر طبقًا من القائمة واضغط على + لإضافته.',
    browse: 'تصفح القائمة',
    reopenLast: 'إعادة فتح آخر طلب على واتساب',
  },
  info: {
    badge: 'زورونا',
    badgeAlt: 'Infos pratiques',
    title: 'قريبون منك في حي العودة',
    highlight: ['العودة'],
    intro: 'نستقبلكم من الثلاثاء إلى الأحد. اطلب التوصيل إلى باب منزلك، أو مرّ لاستلام طلبك من المطعم.',
    hoursTitle: 'أوقات العمل',
    today: 'اليوم',
    locationTitle: 'الموقع',
    mapTitle: `خريطة موقع مطعم مارو زين في ${CITY.ar}`,
    showMap: 'عرض الخريطة التفاعلية',
    directions: 'الاتجاهات على Google Maps',
    copy: 'نسخ العنوان',
    copied: 'تم نسخ العنوان',
    contactTitle: 'اتصل بنا أو راسلنا على واتساب',
    call: 'اتصال',
    whatsapp: 'واتساب',
    reviewsTitle: 'آراء الزبائن',
    rating: (value: number) => `التقييم ${value} من 5`,
    reviews: (n: number) => `${count(n, 'تقييم واحد', 'تقييمان', 'تقييمات', 'تقييمًا')} على Google`,
    follow: 'تابعونا',
  },
  footer: {
    linksLabel: 'روابط سريعة',
    links: 'روابط',
    menu: 'القائمة والطلب',
    hours: 'أوقات العمل',
    location: 'الموقع',
    contact: 'تواصل',
    instagram: 'مارو زين على إنستغرام',
    facebook: 'مارو زين على فيسبوك',
    rights: 'جميع الحقوق محفوظة.',
    country: 'المغرب',
  },
  wa: {
    headline: (n: number) => `Commande #${n} (طلب رقم ${n})`,
    service: 'نوع الخدمة',
    delivery: '🛵 توصيل (Livraison)',
    takeaway: '🥡 استلام من المطعم (Emporté)',
    name: 'الاسم',
    phone: 'الهاتف',
    address: 'العنوان',
    notes: 'ملاحظات',
    items: '🍽️ الطلبات',
    subtotal: 'المجموع الفرعي',
    deliveryRow: 'التوصيل',
    deliveryNone: 'استلام — بدون توصيل',
    deliveryFree: 'مجاني ✅',
    total: '💰 المجموع',
  },
};

export type Dictionary = typeof ar;
