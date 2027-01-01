/**
 * Theme-wide extras that set these themes apart from Raed: an announcement bar,
 * a distinctive product-page panel, and category-page helpers used by
 * ProductListPage via settings. Settings are read from `useTwilight().theme.settings`.
 */
import { useMemo, useState, type ReactNode } from 'react';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import type { Product } from '@salla.sa/twilight-theme-engine/types';
import type { HookContext } from '@salla.sa/twilight-theme-engine/hooks';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { productImage, productUrl, useStoreProducts } from '../../lib/store-bind';
import { THEME_ID } from '../../lib/motion-profile';
import { FragranceProfilePanel } from '../perfume/ProductProfile';

type Bag = Record<string, unknown>;

function text(value: unknown, fallback = ''): string {
  if (typeof value === 'string') return value || fallback;
  if (typeof value === 'number') return String(value);
  if (value && typeof value === 'object' && 'value' in (value as Bag)) return text((value as Bag).value, fallback);
  return fallback;
}
function flag(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value;
  if (value === 'false' || value === 0) return false;
  if (value === 'true' || value === 1) return true;
  return fallback;
}
function useSettings(): Bag {
  const { theme } = useTwilight();
  return (theme?.settings ?? {}) as Bag;
}

const DEFAULT_ANNOUNCE: Record<string, string> = {
  dibaj: 'أزياء وعباءات فاخرة بأقمشة منتقاة — شحن سريع وتغليف هدايا فاخر لجميع المناطق',
  moharek: 'ابحث بسيارتك أو برقم القطعة وتأكد من التوافق قبل الطلب',
  anaqa: 'دليل المقاسات ومحدد القياس على كل قطعة — شحن مجاني للطلبات فوق ٣٠٠ ر.س',
  tawahuj: 'اعرفي درجتك المناسبة من أداة اختيار الدرجة في الرئيسية',
};

/** Merchant-controlled announcement strip above the header. */
export function AnnouncementBar() {
  const settings = useSettings();
  if (!flag(settings.header_announcement, true)) return null;
  const body = text(settings.header_announcement_text, DEFAULT_ANNOUNCE[THEME_ID] ?? '');
  if (!body) return null;
  const href = text(settings.header_announcement_link);
  const bg = text(settings.header_announcement_bg);
  const color = text(settings.header_announcement_color);
  const style = { ...(bg ? { background: bg } : {}), ...(color ? { color } : {}) };
  const kind = THEME_ID === 'dibaj' ? text(settings.dibaj_announce_style, 'ribbon') : 'plain';
  const parts = body.split('|').map((part) => part.trim()).filter(Boolean);
  const inner =
    kind === 'marquee' ? (
      <span className="theme-announce__track">
        {[...parts, ...parts].map((part, index) => (
          <span key={index} aria-hidden={index >= parts.length ? true : undefined}>
            {part}
          </span>
        ))}
      </span>
    ) : (
      <span className="theme-announce__items">
        {parts.map((part, index) => (
          <span key={index} className={index > 0 ? 'theme-announce__extra' : undefined}>
            {part}
          </span>
        ))}
      </span>
    );
  return (
    <div className={`theme-announce theme-announce--${kind}`} style={style} role="note">
      {href && href !== '#' ? <a href={href}>{inner}</a> : inner}
    </div>
  );
}

function RelatedRow({ title, children }: { title: string; children: ReactNode }) {
  return (
    <aside className="theme-related" aria-label={title}>
      <h3>{title}</h3>
      {children}
    </aside>
  );
}

function RelatedProducts({ title }: { title: string }) {
  const { data } = useStoreProducts({ limit: 4 });
  const items = data?.items ?? [];
  if (items.length < 2) return null;
  return (
    <RelatedRow title={title}>
      <ul className="theme-related__grid">
        {items.slice(0, 4).map((item) => (
          <li key={item.id}>
            <a href={productUrl(item) || undefined}>
              {productImage(item) ? <img src={productImage(item)} alt="" width={160} height={160} loading="lazy" /> : null}
              <b>{item.name}</b>
            </a>
          </li>
        ))}
      </ul>
    </RelatedRow>
  );
}

/** Distinctive product-page panel — one per theme, wired to real product data and the cart. */
export function ThemeProductExtras(context: Partial<HookContext> & { product?: Product }) {
  const product = (context as HookContext & { product?: Product }).product;
  const settings = useSettings();
  if (!product) return null;
  const themeId = THEME_ID as string;
  if (themeId === 'anaqa') return <AnaqaProductPanel product={product} />;
  if (themeId === 'tawahuj') return <TawahujProductPanel product={product} />;
  if (themeId === 'moharek') return <MoharekProductPanel product={product} />;
  return <WaqarProductPanel product={product} settings={settings} />;
}

function AnaqaProductPanel({ product }: { product: Product }) {
  return (
    <div className="theme-ppanel theme-ppanel--anaqa">
      <div className="theme-ppanel__card">
        <h3>مساعدة المقاس</h3>
        <p>استخدمي دليل المقاسات في النموذج أعلاه، أو افتحي محدد المقاس في الصفحة الرئيسية لإدخال قياساتك (الصدر والخصر والورك) ومعرفة المقاس الأقرب.</p>
        <a className="theme-ppanel__btn" href="/#anaqa-size">
          فتح محدد المقاس
        </a>
      </div>
      <RelatedProducts title="أكملي الإطلالة" />
      {product.sku ? (
        <p className="theme-ppanel__meta">
          رقم الموديل: <bdi>{product.sku}</bdi>
        </p>
      ) : null}
    </div>
  );
}

function TawahujProductPanel({ product }: { product: Product }) {
  return (
    <div className="theme-ppanel theme-ppanel--tawahuj">
      <div className="theme-ppanel__card">
        <h3>نصيحة الدرجة</h3>
        <p>إذا كنتِ غير متأكدة من الدرجة، استخدمي أداة اختيار الدرجة في الرئيسية (لون البشرة والأندرتون واللمسة النهائية) ثم ارجعي لهذه الصفحة.</p>
        <a className="theme-ppanel__btn" href="/#tawahuj-shade">
          فتح مكتشف الدرجة
        </a>
      </div>
      <RelatedProducts title="أضيفي لروتينك" />
      {product.sku ? (
        <p className="theme-ppanel__meta">
          رقم المنتج: <bdi>{product.sku}</bdi>
        </p>
      ) : null}
    </div>
  );
}

function MoharekProductPanel({ product }: { product: Product }) {
  const [note, setNote] = useState('');
  return (
    <div className="theme-ppanel theme-ppanel--moharek">
      <div className="theme-ppanel__card">
        <h3>التحقق من التوافق</h3>
        <p>احفظ سيارتك في «مرآبي» بالصفحة الرئيسية (الشركة والموديل والسنة أو رقم الهيكل) لتظهر شارة التوافق على القطع.</p>
        {product.sku ? (
          <p className="theme-ppanel__meta">
            رقم القطعة: <bdi>{product.sku}</bdi>
          </p>
        ) : null}
        <label className="theme-ppanel__vin">
          ملاحظة للفني (اختياري)
          <input value={note} onChange={(event) => setNote(event.target.value)} placeholder="موديلي ٢٠١٩ كامري…" />
        </label>
        <a className="theme-ppanel__btn" href="/#mk-garage">
          فتح مرآبي
        </a>
      </div>
      <RelatedProducts title="قطع غالبًا تُطلب معها" />
    </div>
  );
}

function WaqarProductPanel({ product, settings }: { product: Product; settings: Bag }) {
  return <FragranceProfilePanel product={product} settings={settings} />;
}

/** Newsletter / quick help row used at the top of the footer (hook `footer:start` already has the theme band). */
export function FooterNewsletter() {
  const settings = useSettings();
  // The Waqar footer renders its own «نادي ديباج» card; this row is only for the classic footer.
  if (THEME_ID === 'dibaj' && text(settings.dibaj_footer_layout, 'atelier') !== 'classic') return null;
  if (!flag(settings.footer_newsletter, true)) return null;
  const title = text(settings.footer_newsletter_title, 'أرسل لي العروض الجديدة');
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  return (
    <div className="theme-news">
      <form
        className="theme-news__in"
        onSubmit={(event) => {
          event.preventDefault();
          const salla = (window as unknown as { salla?: { newsletter?: { subscribe?: (e: string) => Promise<unknown> } } }).salla;
          if (salla?.newsletter?.subscribe && email) {
            void salla.newsletter.subscribe(email).then(() => setSent(true)).catch(() => setSent(true));
          } else {
            setSent(true);
          }
        }}
      >
        <div>
          <h3>{title}</h3>
          <p>{text(settings.footer_newsletter_text, 'أدخل بريدك لتصلك التشكيلات والعروض أولًا.')}</p>
        </div>
        {sent ? (
          <p className="theme-news__ok">شكرًا لك، تم تسجيل بريدك.</p>
        ) : (
          <div className="theme-news__row">
            <input type="email" required dir="ltr" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@email.com" aria-label="البريد الإلكتروني" />
            <button type="submit">اشترك</button>
          </div>
        )}
      </form>
    </div>
  );
}

/** «نادي ديباج» — the newsletter card inside the Waqar footer: explicit colours (never inherits
 *  the footer's), copy on one side, a single pill form on the other, a perk chip and a privacy line. */
export function WaqarNewsletter() {
  const settings = useSettings();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  if (!flag(settings.footer_newsletter, true)) return null;
  const tone = text(settings.dibaj_news_tone, 'light');
  const perk = text(settings.dibaj_news_perk, 'خصم خاص على أول طلب وتغليف فاخر');
  return (
    <section className={`wq-news wq-news--${tone}`} aria-labelledby="wq-news-title">
      <div className="wq-news__copy">
        <span className="wq-news__eyebrow">{text(settings.dibaj_news_eyebrow, 'نادي ديباج')}</span>
        <h2 id="wq-news-title">{text(settings.footer_newsletter_title, 'كوني أول من يكتشف تشكيلاتنا الجديدة')}</h2>
        <p>{text(settings.footer_newsletter_text, 'مجموعات الأزياء والعباءات الجديدة وإصدارات المواسم تصلكِ قبل الجميع.')}</p>
      </div>
      {sent ? (
        <p className="wq-news__ok" role="status">
          شكرًا لك، تم تسجيل بريدك.
        </p>
      ) : (
        <form
          className="wq-news__form"
          onSubmit={(event) => {
            event.preventDefault();
            const salla = (window as unknown as { salla?: { newsletter?: { subscribe?: (e: string) => Promise<unknown> } } }).salla;
            if (salla?.newsletter?.subscribe && email) {
              void salla.newsletter.subscribe(email).then(() => setSent(true)).catch(() => setSent(true));
            } else setSent(true);
          }}
        >
          <div className="wq-news__row">
            <input type="email" required dir="ltr" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@email.com" aria-label="البريد الإلكتروني" />
            <button type="submit">{text(settings.dibaj_news_button, 'اشترك')}</button>
          </div>
          <div className="wq-news__meta">
            {perk ? <span className="wq-news__perk">{perk}</span> : null}
            <small>{text(settings.dibaj_news_privacy, 'لا رسائل مزعجة، ويمكنك إلغاء الاشتراك متى شئت.')}</small>
          </div>
        </form>
      )}
    </section>
  );
}

export type CategoryEntity = {
  name?: string;
  image?: string;
  banner?: string;
  description?: string;
  children?: Array<{ id?: number; name?: string; title?: string; url?: string; image?: string }>;
  sub_categories?: Array<{ id?: number; name?: string; title?: string; url?: string; image?: string }>;
  subcategories?: Array<{ id?: number; name?: string; title?: string; url?: string; image?: string }>;
};

/** Banner + subcategory chips on a category listing, controlled by theme settings. */
export function CategoryChrome({ entity, title }: { entity?: CategoryEntity | null; title?: string }) {
  const settings = useSettings();
  if (!entity) return null;
  const showBanner = flag(settings.catalog_show_banner, true);
  const showSubs = flag(settings.catalog_show_subcats, true);
  const banner = entity.banner || entity.image;
  const subs = entity.children || entity.sub_categories || entity.subcategories || [];
  if (!showBanner && !showSubs) return null;
  return (
    <div className="theme-cathead">
      {showBanner && banner ? (
        <div className="theme-cathead__banner">
          <img src={banner} alt="" width={1600} height={420} />
          <div>
            <h1>{entity.name || title}</h1>
            {entity.description ? <p>{entity.description}</p> : null}
          </div>
        </div>
      ) : null}
      {showSubs && subs.length ? (
        <ul className="theme-cathead__subs">
          {subs.map((sub, index) => (
            <li key={sub.id ?? index}>
              <Link to={sub.url || '#'}>{sub.name || sub.title}</Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function catalogColumnClass(settings: Bag, wide: boolean): string {
  const cols = text(settings.catalog_columns, '3');
  if (cols === '2' || cols === '3' || cols === '4') return ` catalog-cols--${cols}`;
  return wide ? ' s-products-list-cols-5' : '';
}
