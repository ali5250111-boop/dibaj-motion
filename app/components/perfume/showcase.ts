/**
 * Default content for the Dibaj fashion & abayas showcase (fresh install / theme preview,
 * before the merchant places home blocks). Mirrors twilight.json defaults so the editor and
 * storefront look consistent. Product rows are replaced by real store products on live stores.
 */
type Bag = Record<string, unknown>;
const img = (name: string) => `/images/dibaj-${name}.webp`;

export const SAMPLE_PRODUCTS: Bag[] = [
  { name: 'عباية كريب ملكي بتطريز ناعم', price: '490', image: img('p2'), notes: 'كريب ملكي، قصّة انسيابية، طرحة مطابقة', concentration: 'كريب ملكي', size: '54', family: 'كريب ملكي', occasion: 'مناسبات', intensity: 'انسيابي', badge: 'الأكثر طلبًا' },
  { name: 'فستان سهرة حريري انسيابي', price: '640', old: '720', image: img('p1'), notes: 'حرير طبيعي، تطريز يدوي، ياقة كلاسيكية', concentration: 'حرير', size: '56', family: 'حرير', occasion: 'سهرات', intensity: 'ناعم' },
  { name: 'طقم كارديغان يومي فاخر', price: '340', image: img('p3'), notes: 'لينن فاخر، أكمام واسعة، خفيف للنهار', concentration: 'لينن', size: '52', family: 'لينن', occasion: 'يومي', intensity: 'خفيف' },
  { name: 'حقيبة يد جلدية كلاسيكية', price: '580', image: img('p4'), notes: 'شيفون حريري، تطريز شامبين، بطانة كاملة', concentration: 'شيفون', size: '56', family: 'مناسبات', occasion: 'مناسبات', intensity: 'متوسط', badge: 'جديد' },
  { name: 'فستان ميدي يومي بحزام', price: '390', image: img('p5'), notes: 'كريب ياباني، مقاوم للتجعد، جيوب جانبية', concentration: 'كريب ياباني', size: '54', family: 'كريب ملكي', occasion: 'دوام', intensity: 'ثابت' },
  { name: 'حذاء كعب كلاسيكي للمناسبات', price: '420', image: img('p6'), notes: 'كريب وحرير، قطعة داخلية ناعمة، تغليف فاخر', concentration: 'طقم فاخر', size: '58', family: 'حرير', occasion: 'سهرات', intensity: 'فاخر', badge: 'إصدار محدود' },
];

export const showcase: { kind: string; data: Bag }[] = [
  {
    kind: 'hero',
    data: {
      video: true,
      video_url: 'https://cdn.jsdelivr.net/gh/ali5250111-boop/dibaj-motion@2a59411/public/images/dibaj-hero.mp4',
      video_mobile: 'https://cdn.jsdelivr.net/gh/ali5250111-boop/dibaj-motion@2a59411/public/images/dibaj-hero-m.mp4',
      layout: 'cinema',
      height: 'tall',
      overlay: 'medium',
      align: 'start',
      eyebrow: 'مجموعة الموسم الجديدة',
      title: 'ديباج.. فخامة النسيج وأناقة الحضور',
      subtitle: 'عباءات وأزياء مصممة بعناية من أجود خامات الكريب الملكي والحرير الطبيعي بقصّات تمنحكِ انسيابية وثقة في كل مناسبة.',
      cta: 'تسوّقي التشكيلة',
      cta_url: '/products',
      cta2: 'استعرضي الأقسام',
      cta2_url: '#dibaj-categories',
      show_notes: true,
      notes: 'كريب ملكي، حرير طبيعي، لينن صيفي، تطريز يدوي',
      image: img('hero'),
    },
  },
  {
    kind: 'categories',
    data: {
      layout: 'arches',
      columns: 6,
      eyebrow: 'تسوّقي حسب القسم',
      title: 'تشكيلة تناسب كل إطلالة',
      subtitle: 'انتقي قسمكِ المفضل من العباءات اليومية وقطع المناسبات الفاخرة.',
      items: [
        { title: 'عباءات يومية', subtitle: 'راحة وأناقة للنهار', image: img('p1'), url: '/products' },
        { title: 'عباءات مناسبات', subtitle: 'تطريز فاخر وحضور راقٍ', image: img('p2'), url: '/products' },
        { title: 'جلابيات فاخرة', subtitle: 'تصاميم استقبال مميزة', image: img('p4'), url: '/products' },
        { title: 'عبايات دوام', subtitle: 'قصّات عملية ثابتة', image: img('p5'), url: '/products' },
        { title: 'أطقم متكاملة', subtitle: 'عباية وفستان داخلي', image: img('p6'), url: '/products' },
        { title: 'طرح ونقابات', subtitle: 'خامات ناعمة مطابقة', image: img('p3'), url: '/products' },
      ],
    },
  },
  {
    kind: 'collection',
    data: {
      eyebrow: 'اختيارات الموسم',
      title: 'الأكثر حضورًا هذا الموسم',
      subtitle: 'قطع مختارة من أحدث إصدارات المتجر بخامات منتقاة.',
      all_label: 'عرض جميع القطع',
      all_url: '/products',
      columns: 4,
      card_style: 'elevated',
      show_notes: true,
      show_conc: true,
      show_size: false,
      button: 'أضيفي للسلة',
      items: SAMPLE_PRODUCTS.slice(0, 4),
    },
  },
  {
    kind: 'atelier',
    data: {
      eyebrow: 'حكاية النسيج',
      title: 'من اختيار الخيط حتى اللمسة الأخيرة',
      body: 'ننتقي أقمشة الكريب الياباني والحرير الطبيعي بعناية لضمان ثبات اللون وانسيابية القصّة، مع خياطة دقيقة ومراجعة جودة لكل قطعة قبل التغليف.',
      cta: 'اكتشفي التشكيلة',
      cta_url: '/products',
      image: img('atelier'),
      stats: [
        { value: '١٠٠٪', label: 'أقمشة منتقاة بعناية' },
        { value: '٥٢–٦٠', label: 'مقاسات دقيقة وموحدة' },
        { value: '١٤ يوم', label: 'استبدال مرن ومريح' },
      ],
    },
  },
  {
    kind: 'fabric-filter',
    data: {
      eyebrow: 'تسوّقي حسب القماش',
      title: 'اختاري الخامة المناسبة لإطلالتكِ',
      subtitle: 'تصفحي القطع حسب نوع القماش لتجدي ما يلائم موسمكِ ومناسبتكِ.',
      tabs: 'الكل، كريب ملكي، حرير، لينن، مناسبات',
      columns: 4,
      button: 'أضيفي للسلة',
      items: SAMPLE_PRODUCTS,
    },
  },
  {
    kind: 'occasions',
    data: {
      layout: 'tabs',
      eyebrow: 'إطلالات لكل مناسبة',
      title: 'نسّقي إطلالتكِ حسب وقتكِ ومناسبتكِ',
      subtitle: 'اقتراحات عملية تساعدكِ على اختيار القصّة والقماش الأنسب.',
      items: [
        { name: 'إطلالة يومية', time: 'صباح ومساء', title: 'خفة وانسيابية طوال اليوم', body: 'خامات لينن وكريب خفيف تمنحكِ راحة وحركة سلسة في المشاوير اليومية.', families: 'لينن، كريب خفيف', image: img('p3'), icon: 'sicon-sun' },
        { name: 'دوام ورسميات', time: 'أيام العمل', title: 'أناقة عملية بقصّات ثابتة', body: 'كريب ياباني مقاوم للتجعد يحافظ على مظهر مرتب طوال ساعات العمل.', families: 'كريب ياباني، قصّة مستقيمة', image: img('p5'), icon: 'sicon-briefcase' },
        { name: 'سهرات ومناسبات', time: 'المساء', title: 'تفاصيل مطرزة وحضور فاخر', body: 'حرير طبيعي وشيفون بتطريز ناعم لإطلالة راقية في المناسبات الخاصة.', families: 'حرير، شيفون مطرز', image: img('p2'), icon: 'sicon-star' },
      ],
      samples: SAMPLE_PRODUCTS,
    },
  },
  {
    kind: 'promise',
    data: {
      items: [
        { icon: 'sicon-shield-check', title: 'أقمشة أصلية منتقاة', text: 'خامات كريب وحرير ولينن مختبرة للجودة والثبات.' },
        { icon: 'sicon-ruler', title: 'مقاسات دقيقة ٥٢–٦٠', text: 'جدول مقاسات واضح يضمن ملاءمة مثالية من أول طلب.' },
        { icon: 'sicon-gift', title: 'تغليف هدايا فاخر', text: 'صندوق أنيق وبطاقة إهداء جاهزة للمناسبات.' },
        { icon: 'sicon-shipping-fast', title: 'شحن سريع وموثوق', text: 'توصيل لجميع مناطق المملكة والخليج مع تتبع فوري.' },
      ],
    },
  },
];
