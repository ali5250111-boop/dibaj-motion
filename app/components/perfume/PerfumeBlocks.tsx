/**
 * وقار للعطور والعود — home sections built for perfume, oud and bakhoor stores.
 *
 * hero (with notes ribbon + incense smoke) → fragrance families → scent finder →
 * perfume collection (concentration, size, price per ml, notes) → oud origin story →
 * gift-set builder → samples / discovery set → store promises.
 *
 * Every section is a theme-editor block (`home.waqar-*` in twilight.json). Product and
 * category content comes from the merchant's real catalogue (store-bind); the bundled
 * photos are only used before a store has products (theme preview).
 */
import { useId, useMemo, useState, type ReactNode } from 'react';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { usePublishShownProducts } from '../../lib/home-dedupe';
import { Reveal, useParallax, useTilt } from '../../lib/motion';
import {
  addToCart,
  asCatalogItem,
  bindCategories,
  hrefOf,
  itemId,
  liveOnly,
  pickerIds,
  useBoundItems,
  type BoundItem,
} from '../../lib/store-bind';
import { concentrationOf, parseFragrance, plainText, pricePerUnit, sizeOf, splitList } from './fragrance';
import { linkCategoryCards, useStoreCategories, viewAllHref } from '../../lib/store-categories';
import { showcase } from './showcase';
import { PLUS_BLOCKS } from './PerfumePlus';

type Bag = Record<string, unknown>;
export const THEME_KEY = 'dibaj';
export const IMG = (name: string) => `/images/dibaj-${name}.webp`;
export const PHOTOS = [1, 2, 3, 4, 5, 6].map((n) => IMG(`p${n}`));

/* ---------------------------------------------------------------- value helpers */

export function text(value: unknown, fallback = ''): string {
  if (typeof value === 'string') return value.trim() ? value : fallback;
  if (typeof value === 'number') return String(value);
  if (Array.isArray(value) && value[0] && typeof value[0] === 'object' && 'value' in value[0]) {
    return text((value[0] as { value?: unknown }).value, fallback);
  }
  if (value && typeof value === 'object' && 'value' in value) return text((value as { value?: unknown }).value, fallback);
  return fallback;
}
export function flag(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value;
  if (value === 'true' || value === 1 || value === '1') return true;
  if (value === 'false' || value === 0 || value === '0') return false;
  return fallback;
}
/**
 * Placeholder rows describe placeholder products; once a row is bound to a real
 * product, descriptive fields are only read from the row when the merchant
 * linked that row to a product. Default rows (no product id, no product URL)
 * never lend notes, badges, concentration, size, kind or hours to a real product.
 */
const SAMPLE_ONLY = new Set(['notes', 'concentration', 'size', 'badge', 'family', 'occasion', 'intensity', 'intensity_level', 'longevity', 'hours', 'kind']);
function placeholderRow(item: Bag): boolean {
  if (item.__sample) return true;
  const url = text(item.url ?? item['items.url']);
  const id = text(item.product_id ?? item['items.product_id']);
  return !id && (!url || /search\?/.test(url));
}
export function cell(item: Bag, key: string): string {
  if (item.__product && SAMPLE_ONLY.has(key) && (item.__fromSample === true || (item.__fromSample === undefined && placeholderRow(item)))) return '';
  if (key in item) return text(item[key]);
  const hit = Object.keys(item).find((name) => name.endsWith(`.${key}`));
  return hit ? text(item[hit]) : '';
}
export function rows(value: unknown): Bag[] {
  return Array.isArray(value) ? value.filter((row): row is Bag => !!row && typeof row === 'object') : [];
}
export function num(value: unknown, fallback: number, min = 1, max = 6): number {
  const n = Number(text(value));
  return Number.isFinite(n) && n > 0 ? Math.min(max, Math.max(min, n)) : fallback;
}
export function useSettings(): Bag {
  const { theme } = useTwilight();
  return (theme?.settings ?? {}) as Bag;
}
export function useMoney() {
  return (value: unknown) => {
    const n = Number(value);
    if (!Number.isFinite(n) || n <= 0) return '';
    return `${n.toLocaleString('en-US', { maximumFractionDigits: 2 })} ر.س`;
  };
}

/* ---------------------------------------------------------------- shared pieces */

export function SectionHead({ eyebrow, title, subtitle, align = 'center', aside }: { eyebrow?: string; title?: string; subtitle?: string; align?: string; aside?: ReactNode }) {
  if (!eyebrow && !title && !subtitle && !aside) return null;
  return (
    <header className={`pf-head pf-head--${align}`}>
      <div>
        {eyebrow ? <span className="pf-eyebrow">{eyebrow}</span> : null}
        {title ? <h2 className="pf-title">{title}</h2> : null}
        {subtitle ? <p className="pf-sub">{subtitle}</p> : null}
      </div>
      {aside}
    </header>
  );
}

/** The «مكتشف العطر» section was removed; links that pointed to #dibaj-categories now go to the fragrance families. */
export function retargetFinder(url: string): string {
  return url.replace(/#dibaj-categories\b/g, '#dibaj-categories');
}

export function Cta({ href, className = 'pf-btn', children }: { href?: string; className?: string; children: ReactNode }) {
  const url = hrefOf(href);
  if (!url || !children) return null;
  return (
    <a className={className} href={url}>
      {children}
    </a>
  );
}

export function useAdd() {
  const [state, setState] = useState<Record<string, 'busy' | 'done' | undefined>>({});
  const add = async (key: string, ids: number[], href?: string, notes?: string) => {
    if (!ids.length) {
      if (href) window.location.assign(href);
      return;
    }
    setState((s) => ({ ...s, [key]: 'busy' }));
    const ok = await addToCart(ids, 1, notes);
    setState((s) => ({ ...s, [key]: ok ? 'done' : undefined }));
    if (ok) window.setTimeout(() => setState((s) => ({ ...s, [key]: undefined })), 1800);
    else if (href) window.location.assign(href);
  };
  return { state, add };
}

export const BagIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <path d="M6 8h12l-1 12H7L6 8Z" />
    <path d="M9 8V6a3 3 0 0 1 6 0v2" />
  </svg>
);

/* ---------------------------------------------------------------- perfume card */

export type CardOpts = { notes: boolean; conc: boolean; size: boolean; style: string; button: string };

export function PerfumeCard({ item, index, opts, onAdd, state }: { item: Bag; index: number; opts: CardOpts; onAdd: (key: string, ids: number[], href?: string) => void; state?: string }) {
  const tilt = useTilt<HTMLElement>();
  const money = useMoney();
  const name = cell(item, 'name');
  const href = hrefOf(cell(item, 'url'));
  const id = itemId(item) ?? (item as BoundItem).__productId;
  const product = ((item as BoundItem).__product ?? {}) as unknown as Bag;
  const desc = plainText(product.description ?? product.subtitle ?? '');
  const conc = cell(item, 'concentration') || concentrationOf(name, desc)?.code || '';
  const size = cell(item, 'size') ? sizeOf(cell(item, 'size')) : sizeOf(name, desc);
  const profile = parseFragrance(product.description);
  const notes = (cell(item, 'notes') ? splitList(cell(item, 'notes')) : profile ? [...profile.top, ...profile.heart, ...profile.base] : []).slice(0, 3);
  const price = cell(item, 'price');
  const old = cell(item, 'old');
  const image = cell(item, 'image') || PHOTOS[index % PHOTOS.length];
  const key = String(id ?? index);
  const Media = href ? 'a' : 'div';
  return (
    <article ref={tilt} className={`pf-card pf-card--${opts.style} tilt`}>
      <Media className="pf-card__media" href={href || undefined}>
        <img src={image} alt={name} width={600} height={800} loading="lazy" decoding="async" />
        {opts.conc && conc ? <span className="pf-card__conc">{conc}</span> : null}
        {cell(item, 'badge') ? <em className="pf-card__badge">{cell(item, 'badge')}</em> : old ? <em className="pf-card__badge">عرض</em> : null}
      </Media>
      <div className="pf-card__body">
        {opts.notes && notes.length ? <p className="pf-card__notes">{notes.join(' · ')}</p> : null}
        <h3 className="pf-card__name">{href ? <a href={href}>{name}</a> : name}</h3>
        {opts.size && size ? (
          <p className="pf-card__meta">
            <span>
              {size.amount} {size.unit}
            </span>
            {pricePerUnit(price, size) ? <span>{pricePerUnit(price, size)}</span> : null}
          </p>
        ) : null}
        <div className="pf-card__foot">
          <p className="pf-card__price">
            <b>{money(price)}</b>
            {old ? <s>{money(old)}</s> : null}
          </p>
          <button
            type="button"
            className={`pf-add${state === 'done' ? ' is-done' : ''}`}
            aria-label={`${opts.button}: ${name}`}
            disabled={state === 'busy'}
            onClick={() => onAdd(key, id ? [id] : [], href)}
          >
            {state === 'done' ? '✓' : <BagIcon />}
            <span>{state === 'done' ? 'أضيف' : opts.button}</span>
          </button>
        </div>
      </div>
    </article>
  );
}

/* ---------------------------------------------------------------- 1. hero */

function Hero({ data }: { data: Bag }) {
  const media = useParallax<HTMLDivElement>();
  const useVideo = flag(data.video, true);
  const layout = text(data.layout, useVideo ? 'cinema' : 'daylight');
  const light = layout === 'daylight' && !useVideo;
  const height = text(data.height, 'tall');
  const overlay = text(data.overlay, 'medium');
  const notes = splitList(text(data.notes));
  const image = text(data.image) || IMG('hero');
  const mobile = text(data.image_mobile);
  const videoUrl = text(data.video_url, 'https://cdn.jsdelivr.net/gh/ali5250111-boop/dibaj-motion@2a59411/public/images/dibaj-hero.mp4');
  const videoMobile = text(data.video_mobile, 'https://cdn.jsdelivr.net/gh/ali5250111-boop/dibaj-motion@2a59411/public/images/dibaj-hero-m.mp4');
  return (
    <section
      className={`pf-hero pf-hero--${layout}${light ? ' pf-hero--light' : ''}${useVideo ? ' pf-hero--video' : ''} pf-hero--h-${height} pf-hero--ov-${overlay} pf-hero--align-${text(data.align, 'start')}`}
      style={text(data.text_color) && !(light && text(data.text_color).toLowerCase() === '#f6eee2') ? { ['--pf-hero-ink' as string]: text(data.text_color) } : undefined}
    >
      <div className="pf-hero__media" ref={media}>
        {useVideo ? (
          <video autoPlay muted loop playsInline poster={image} aria-label={text(data.title)}>
            {videoMobile ? <source src={videoMobile} media="(max-width: 767px)" type="video/mp4" /> : null}
            <source src={videoUrl} type="video/mp4" />
          </video>
        ) : (
          <picture>
            {mobile ? <source media="(max-width: 767px)" srcSet={mobile} /> : null}
            <img src={image} alt={text(data.title)} width={1600} height={900} fetchPriority="high" />
          </picture>
        )}
      </div>
      <div className="pf-hero__copy">
        {text(data.eyebrow) ? <span className="pf-eyebrow">{text(data.eyebrow)}</span> : null}
        <h1>{text(data.title)}</h1>
        {text(data.subtitle) ? <p>{text(data.subtitle)}</p> : null}
        <div className="pf-hero__ctas">
          <Cta href={text(data.cta_url)}>{text(data.cta)}</Cta>
          <Cta href={retargetFinder(text(data.cta2_url))} className="pf-btn pf-btn--ghost">
            {text(data.cta2)}
          </Cta>
        </div>
        {flag(data.show_notes, true) && notes.length ? (
          <ul className="pf-hero__notes" aria-label={text(data.notes_label, 'خامات المجموعة')}>
            {notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- 2. fragrance families */

function Families({ data }: { data: Bag }) {
  const categories = useStoreCategories();
  const items = linkCategoryCards(
    bindCategories(data.categories, rows(data.items)),
    categories,
    (item) => cell(item, 'title') || cell(item, 'name'),
    (item) => cell(item, 'url'),
  );
  const layout = text(data.layout, 'arches');
  if (!items.length) return null;
  return (
    <Reveal className={`pf-sec pf-families pf-families--${layout}`} id="dibaj-categories">
      <SectionHead eyebrow={text(data.eyebrow)} title={text(data.title)} subtitle={text(data.subtitle)} />
      <div className="pf-families__grid" style={{ ['--pf-cols' as string]: num(data.columns, 6, 2, 6) }}>
        {items.map((item, index) => {
          const href = hrefOf(cell(item, 'url'));
          return (
            <a
              key={`${cell(item, 'title')}-${index}`}
              className="pf-family tilt"
              href={href || undefined}
              style={cell(item, 'color') ? { ['--pf-family' as string]: cell(item, 'color') } : undefined}
            >
              <span className="pf-family__img">
                <img src={cell(item, 'image') || PHOTOS[index % PHOTOS.length]} alt="" width={360} height={480} loading="lazy" decoding="async" />
              </span>
              <b>{cell(item, 'title')}</b>
              {cell(item, 'caption') ? <small>{cell(item, 'caption')}</small> : null}
            </a>
          );
        })}
      </div>
    </Reveal>
  );
}

/* ---------------------------------------------------------------- 4. collection */

function Collection({ data }: { data: Bag }) {
  const { items: bound, loading } = useBoundItems(rows(data.items), data.products, { limit: num(data.limit, 8, 2, 16) });
  const items = liveOnly(bound).map(asCatalogItem).slice(0, num(data.limit, 8, 2, 16));
  // Tell «اختر عائلتك العطرية» which products are already on screen here.
  const claimKey = useId();
  usePublishShownProducts(claimKey, items.map((item) => Number(itemId(item) ?? (item as BoundItem).__productId)).filter((id) => Number.isFinite(id) && id > 0), !loading);
  const layout = text(data.layout, 'grid');
  const allHref = viewAllHref(data.all_url);
  const { state, add } = useAdd();
  if (!items.length) return null;
  const opts: CardOpts = {
    notes: flag(data.show_notes, true),
    conc: flag(data.show_concentration, true),
    size: flag(data.show_size, true),
    style: text(data.card_style, 'arch'),
    button: text(data.button_text, 'أضف للسلة'),
  };
  return (
    <Reveal className={`pf-sec pf-collection pf-collection--${layout}`}>
      <SectionHead
        eyebrow={text(data.eyebrow)}
        title={text(data.title)}
        subtitle={text(data.subtitle)}
        align={text(data.head_align, 'split')}
        aside={
          <Cta href={allHref} className="pf-link">
            {text(data.all_text)} ←
          </Cta>
        }
      />
      <div className="pf-collection__grid" style={{ ['--pf-cols' as string]: num(data.columns, 4, 2, 5) }}>
        {items.map((item, index) => {
          const key = String(itemId(item) ?? (item as BoundItem).__productId ?? index);
          return <PerfumeCard key={key} item={item} index={index} opts={opts} onAdd={add} state={state[key]} />;
        })}
      </div>
    </Reveal>
  );
}

/* ---------------------------------------------------------------- 5. oud origin story */

function OudStory({ data }: { data: Bag }) {
  const media = useParallax<HTMLDivElement>();
  const stats = rows(data.stats);
  const origins = rows(data.origins);
  return (
    <Reveal className={`pf-sec pf-story pf-story--${text(data.layout, 'image-start')} pf-tone--${text(data.tone, 'light')}`}>
      <div className="pf-story__in" style={text(data.bg_color) ? { ['--pf-story-bg' as string]: text(data.bg_color) } : undefined}>
        <div className="pf-story__media" ref={media}>
          <img src={text(data.image) || IMG('atelier')} alt={text(data.title)} width={1000} height={750} loading="lazy" decoding="async" />
        </div>
        <div className="pf-story__copy">
          <SectionHead eyebrow={text(data.eyebrow)} title={text(data.title)} align="start" />
          {text(data.text) ? <p className="pf-story__text">{text(data.text)}</p> : null}
          {origins.length ? (
            <ol className="pf-origins">
              {origins.map((row, index) => (
                <li key={index}>
                  <b>{cell(row, 'name')}</b>
                  <span>{cell(row, 'note')}</span>
                </li>
              ))}
            </ol>
          ) : null}
          {stats.length ? (
            <dl className="pf-stats">
              {stats.map((row, index) => (
                <div key={index}>
                  <dt>{cell(row, 'value')}</dt>
                  <dd>{cell(row, 'label')}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          <Cta href={text(data.cta_url)} className="pf-btn pf-btn--gold">
            {text(data.cta)}
          </Cta>
        </div>
      </div>
    </Reveal>
  );
}

/* ---------------------------------------------------------------- 6. gift-set builder */

function GiftBuilder({ data }: { data: Bag }) {
  const { items: bound } = useBoundItems(rows(data.items), data.products, { limit: 8 });
  const catalog = liveOnly(bound).map(asCatalogItem).slice(0, 8);
  const boxes = rows(data.boxes).length ? rows(data.boxes) : [{ name: 'عاجي', color: '#efe6d6' }];
  const max = num(data.max_items, 3, 1, 4);
  const min = num(data.min_items, 2, 1, 4);
  const discount = Number(text(data.discount, '10')) || 0;
  const [box, setBox] = useState(0);
  const [picked, setPicked] = useState<number[]>([]);
  const [message, setMessage] = useState(text(data.message, 'إليك عطرًا يشبهك'));
  const [status, setStatus] = useState<'' | 'busy' | 'done'>('');
  const money = useMoney();
  if (!catalog.length) return null;
  const chosen = picked.map((i) => catalog[i]).filter(Boolean);
  const sum = chosen.reduce((total, item) => total + (Number(cell(item, 'price')) || 0), 0);
  const active = chosen.length >= min && discount > 0;
  const total = active ? sum * (1 - discount / 100) : sum;
  const boxName = cell(boxes[box] ?? {}, 'name');
  const toggle = (index: number) =>
    setPicked((current) => (current.includes(index) ? current.filter((i) => i !== index) : current.length >= max ? [...current.slice(1), index] : [...current, index]));
  const submit = async () => {
    const ids = chosen.map((item) => itemId(item) ?? (item as BoundItem).__productId).filter((id): id is number => !!id);
    if (!ids.length) return;
    setStatus('busy');
    const ok = await addToCart(ids, 1, `صندوق هدية (${boxName})${message ? ` — ${message}` : ''}`);
    setStatus(ok ? 'done' : '');
  };
  return (
    <Reveal className="pf-sec pf-gift">
      <SectionHead eyebrow={text(data.eyebrow)} title={text(data.title)} subtitle={text(data.subtitle)} />
      <div className="pf-gift__in">
        <div className="pf-gift__stage" style={{ ['--pf-box' as string]: cell(boxes[box] ?? {}, 'color') || '#efe6d6' }}>
          <img src={text(data.image) || IMG('gift')} alt="" width={1000} height={750} loading="lazy" decoding="async" />
          <div className="pf-gift__card">
            <small>{boxName}</small>
            <p>{message || '…'}</p>
          </div>
        </div>
        <div className="pf-gift__panel">
          <h3 className="pf-gift__h">
            <i>1</i> {text(data.step_box, 'اختر لون الصندوق')}
          </h3>
          <div className="pf-gift__boxes" role="radiogroup">
            {boxes.map((row, index) => (
              <button
                key={index}
                type="button"
                role="radio"
                aria-checked={box === index}
                aria-label={cell(row, 'name')}
                className={box === index ? 'on' : undefined}
                style={{ ['--c' as string]: cell(row, 'color') || '#16110e' }}
                onClick={() => setBox(index)}
              >
                <i />
                <span>{cell(row, 'name')}</span>
              </button>
            ))}
          </div>
          <h3 className="pf-gift__h">
            <i>2</i> {text(data.step_items, 'اختر حتى')} {max} {text(data.items_word, 'عطور')}
          </h3>
          <ul className="pf-gift__picks">
            {catalog.map((item, index) => (
              <li key={index}>
                <button type="button" aria-pressed={picked.includes(index)} className={picked.includes(index) ? 'on' : undefined} onClick={() => toggle(index)}>
                  <img src={cell(item, 'image') || PHOTOS[index % PHOTOS.length]} alt="" width={120} height={160} loading="lazy" />
                  <span>{cell(item, 'name')}</span>
                  <small>{money(cell(item, 'price'))}</small>
                </button>
              </li>
            ))}
          </ul>
          <h3 className="pf-gift__h">
            <i>3</i> {text(data.step_message, 'اكتب رسالة البطاقة')}
          </h3>
          <textarea className="pf-gift__msg" maxLength={120} value={message} onChange={(event) => setMessage(event.target.value)} aria-label={text(data.step_message, 'اكتب رسالة البطاقة')} />
          <div className="pf-gift__sum">
            <p>
              {chosen.length ? (
                <>
                  {active ? <s>{money(sum)}</s> : null} <b>{money(total)}</b>
                  {active ? <em>خصم {discount}%</em> : discount ? <small>أضف {Math.max(0, min - chosen.length)} لتفعيل خصم {discount}%</small> : null}
                </>
              ) : (
                <small>{text(data.empty_hint, 'اختر العطور التي تريدها في الصندوق')}</small>
              )}
            </p>
            <button type="button" className="pf-btn pf-btn--gold" disabled={!chosen.length || status === 'busy'} onClick={submit}>
              {status === 'done' ? '✓ أضيف الصندوق للسلة' : text(data.button, 'أضف الصندوق للسلة')}
            </button>
          </div>
        </div>
      </div>
    </Reveal>
  );
}

/* ---------------------------------------------------------------- 7. samples / discovery set */

function Samples({ data }: { data: Bag }) {
  const ids = pickerIds(data.product);
  const { items: bound } = useBoundItems([{}], data.product, { limit: 1 });
  const sample = ids.length ? bound[0] : undefined;
  const sampleId = sample?.__productId;
  const { state, add } = useAdd();
  const steps = rows(data.steps);
  const href = hrefOf(sample?.__url, text(data.url));
  return (
    <Reveal className={`pf-sec pf-samples pf-samples--${text(data.layout, 'image-end')}`}>
      <div className="pf-samples__in" style={text(data.bg_color) ? { ['--pf-samples-bg' as string]: text(data.bg_color) } : undefined}>
        <div className="pf-samples__copy">
          {text(data.badge) ? <span className="pf-pill">{text(data.badge)}</span> : null}
          <SectionHead title={text(data.title)} subtitle={text(data.text)} align="start" />
          {steps.length ? (
            <ol className="pf-steps">
              {steps.map((row, index) => (
                <li key={index}>
                  <i>{index + 1}</i>
                  <b>{cell(row, 'title')}</b>
                  <span>{cell(row, 'text')}</span>
                </li>
              ))}
            </ol>
          ) : null}
          <div className="pf-samples__buy">
            {text(data.price_label) ? <b className="pf-samples__price">{text(data.price_label)}</b> : null}
            {sampleId ? (
              <button type="button" className="pf-btn" onClick={() => add('sample', [sampleId], href)}>
                {state.sample === 'done' ? '✓ أضيفت للسلة' : text(data.button, 'اطلب مجموعة العينات')}
              </button>
            ) : (
              <Cta href={href}>{text(data.button, 'اطلب مجموعة العينات')}</Cta>
            )}
          </div>
        </div>
        <div className="pf-samples__media">
          <img src={text(data.image) || IMG('samples')} alt={text(data.title)} width={1000} height={750} loading="lazy" decoding="async" />
        </div>
      </div>
    </Reveal>
  );
}

/* ---------------------------------------------------------------- 8. promises */

function Promise({ data }: { data: Bag }) {
  const items = rows(data.items);
  if (!items.length) return null;
  return (
    <Reveal className={`pf-sec pf-promise pf-promise--${text(data.layout, 'line')}`}>
      <ul>
        {items.map((row, index) => (
          <li key={index}>
            <i className={cell(row, 'icon') || 'sicon-shield-check'} aria-hidden="true" />
            <b>{cell(row, 'title')}</b>
            {cell(row, 'text') ? <small>{cell(row, 'text')}</small> : null}
          </li>
        ))}
      </ul>
    </Reveal>
  );
}

/* ---------------------------------------------------------------- registry */

const BLOCKS: Record<string, (props: { data: Bag }) => ReactNode> = {
  hero: Hero,
  categories: Families,
  collection: Collection,
  atelier: OudStory,
  'look-builder': GiftBuilder,
  'size-care': Samples,
  promise: Promise,
  spotlight: PLUS_BLOCKS.spotlight,
  'fabric-filter': PLUS_BLOCKS['fabric-filter'],
  'fabric-weight': PLUS_BLOCKS['fabric-weight'],
  occasions: PLUS_BLOCKS.occasions,
};

export function PerfumeBlock({ kind, data }: { kind: string; data?: Bag }) {
  const Block = BLOCKS[kind];
  return Block ? <Block data={data ?? {}} /> : null;
}

/** Shown only when the store hasn't placed any home blocks yet (fresh install / theme preview). */
export function PerfumeShowcase() {
  return (
    <div className="pf-home">
      {showcase.map((block, index) => (
        <PerfumeBlock key={`${block.kind}-${index}`} kind={block.kind} data={block.data} />
      ))}
    </div>
  );
}

export function perfumeRegistry() {
  return Object.fromEntries(
    Object.keys(BLOCKS).map((kind) => [
      `${THEME_KEY}-${kind}`,
      function RegisteredPerfumeBlock({ data }: { data?: Bag }) {
        return <PerfumeBlock kind={kind} data={data} />;
      },
    ]),
  );
}

/** Product page top strip: three short merchant promises (editable, can be turned off). */
export function ProductTrustStrip() {
  const settings = useSettings();
  if (!flag(settings.dibaj_trust_strip, true)) return null;
  const items = [
    ['sicon-shield-check', text(settings.dibaj_trust_1, 'أقمشة فاخرة منتقاة')],
    ['sicon-gift', text(settings.dibaj_trust_2, 'تغليف هدايا فاخر')],
    ['sicon-shipping-fast', text(settings.dibaj_trust_3, 'شحن سريع لكل المدن')],
  ].filter(([, label]) => label);
  return (
    <ul className="pf-trust">
      {items.map(([icon, label]) => (
        <li key={label}>
          <i className={icon} aria-hidden="true" />
          {label}
        </li>
      ))}
    </ul>
  );
}

/** Merchant gold accent + page tone (ivory / night) as CSS variables.
 *  The primary colour is Waqar's fixed espresso palette (--t-primary, see perfume.scss), not Salla's «لون المتجر». */
export function ThemeColorVars() {
  const settings = useSettings();
  const accent = text(settings.dibaj_accent_color);
  const tone = text(settings.dibaj_tone, 'ivory');
  const vars = accent ? `--t-accent:${accent};` : '';
  return (
    <style>{`${vars ? `:root{${vars}}` : ''}${tone === 'night' ? 'body{--t-primary-ink:#e9cf9a;--t-bg:#120d0a;--t-fg:#f3e9dc;--t-card:#1c1511;--t-line:rgba(243,233,220,.12);--t-muted:#bfae98}' : ''}`}</style>
  );
}
