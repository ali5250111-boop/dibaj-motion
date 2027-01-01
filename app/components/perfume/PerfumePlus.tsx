/**
 * وقار للعطور والعود — second wave of perfume-store sections (theme editor blocks):
 *
 *  - notes:          «تفاصيل القطعة» spotlight — one perfume told through its top / heart / base notes,
 *                    with longevity and sillage meters (reads the product description when bound).
 *  - family-filter:  scent-family tabs that filter real store products (category, keyword or all).
 *  - intensity:      «مقياس الثقل والانسيابية» — oud oils / bakhoor / perfumes compared by intensity,
 *                    longevity and sillage, sortable by the shopper.
 *  - occasions:      occasions guide — pick an occasion, get the families that suit it and picked products.
 *
 * Every text, list, colour and layout is editable in twilight.json; nothing here invents product data:
 * when a section is bound to a real product, the product's own description speaks.
 */
import { useMemo, useState, type CSSProperties } from 'react';
import { useShownProducts } from '../../lib/home-dedupe';
import { Reveal } from '../../lib/motion';
import { asCatalogItem, hrefOf, itemId, liveOnly, pickerIds, useBoundItems, useStoreProducts, productImage, productPrice, productUrl, type BoundItem } from '../../lib/store-bind';
import { parseFragrance, plainText, splitList, concentrationOf } from './fragrance';
import { categoryHref, labelHref, useStoreCategories } from '../../lib/store-categories';
import { BagIcon, cell, Cta, flag, IMG, num, PerfumeCard, PHOTOS, rows, SectionHead, text, useAdd, useMoney, type CardOpts } from './PerfumeBlocks';

type Bag = Record<string, unknown>;

function Dots({ value, label }: { value: number; label: string }) {
  return (
    <span className="pf-dots" role="img" aria-label={`${label}: ${value} / 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <i key={n} className={n <= value ? 'on' : undefined} />
      ))}
    </span>
  );
}

/* ---------------------------------------------------------------- 9. notes pyramid spotlight */

function NotesSpotlight({ data }: { data: Bag }) {
  // The merchant's pick, else the store's first real product, so the spotlight never shows a made-up perfume.
  const { items: bound } = useBoundItems([{}], data.product, { limit: 1 });
  const live = bound[0] as BoundItem | undefined;
  const product = (live?.__product ?? null) as unknown as Bag | null;
  const parsed = product ? parseFragrance(product.description) : null;
  const tiers = [
    { key: 'top', label: text(data.top_label, 'الخامة'), hint: text(data.top_hint, 'أقمشة مختارة تمنحكِ الراحة والأناقة'), notes: parsed ? parsed.top : splitList(text(data.top)), about: text(data.top_text) },
    { key: 'heart', label: text(data.heart_label, 'القَصّة'), hint: text(data.heart_hint, 'تصميم يمنحكِ حرية الحركة وإطلالة متناسقة'), notes: parsed ? parsed.heart : splitList(text(data.heart)), about: text(data.heart_text) },
    { key: 'base', label: text(data.base_label, 'العناية'), hint: text(data.base_hint, 'تعليمات تحافظ على القماش ولونه'), notes: parsed ? parsed.base : splitList(text(data.base)), about: text(data.base_text) },
  ].filter((tier) => tier.notes.length);
  const [active, setActive] = useState(0);
  const { state, add } = useAdd();
  const money = useMoney();
  // No real store product (or it has no page): hide the section instead of showing placeholder data.
  if (!live || !product) return null;
  const name = live.__name || text(product.name);
  const image = live.__image || productImage(product as never) || IMG('p1');
  const href = hrefOf(live.__url, productUrl(product as never));
  if (!name || !href) return null;
  const price = { price: live.__price, old: live.__old };
  const conc = parsed?.top[0] ?? '';
  const longevity = parsed ? parsed.longevity : num(data.longevity, 0, 0, 5);
  const sillage = parsed ? parsed.sillage : num(data.sillage, 0, 0, 5);
  const occasions = parsed ? parsed.occasions : splitList(text(data.occasions));
  const id = live?.__productId;
  const tier = tiers[Math.min(active, tiers.length - 1)] ?? { key: '', label: '', hint: '', notes: [] as string[], about: '' };
  return (
    <Reveal className={`pf-sec pf-notes pf-notes--${text(data.layout, 'image-start')} pf-tone--${text(data.tone, 'light')}`}>
      <div className="pf-notes__in">
        <figure className="pf-notes__media">
          <img src={image} alt={name} width={600} height={800} loading="lazy" decoding="async" />
          {conc ? <figcaption>{conc}</figcaption> : null}
        </figure>
        <div className="pf-notes__copy">
          <SectionHead eyebrow={text(data.eyebrow)} title={text(data.title)} subtitle={text(data.subtitle)} align="start" />
          {name ? (
            <p className="pf-notes__name">
              {href ? <a href={href}>{name}</a> : name}
              {money(price.price) ? <b>{money(price.price)}</b> : null}
              {price.old && money(price.old) ? <s>{money(price.old)}</s> : null}
            </p>
          ) : null}
          <div className="pf-notes__pyramid" role="tablist" aria-label={text(data.title, 'تفاصيل القطعة')}>
            {tiers.map((row, index) => (
              <button
                key={row.key}
                type="button"
                role="tab"
                aria-selected={index === active}
                className={`pf-notes__tier pf-notes__tier--${row.key}${index === active ? ' on' : ''}`}
                onClick={() => setActive(index)}
                onMouseEnter={() => setActive(index)}
              >
                <span className="pf-notes__label">{row.label}</span>
                <span className="pf-notes__list">{row.notes.join(' · ')}</span>
              </button>
            ))}
          </div>
          <div className="pf-notes__detail" aria-live="polite">
            <b>{tier.label}</b>
            <span>{tier.about || tier.hint}</span>
          </div>
          {flag(data.show_meters, true) && (longevity || sillage) ? (
            <dl className="pf-notes__meters">
              {longevity ? (
                <div>
                  <dt>{text(data.longevity_label, 'ثقل القماش')}</dt>
                  <dd>
                    <Dots value={longevity} label={text(data.longevity_label, 'ثقل القماش')} />
                  </dd>
                </div>
              ) : null}
              {sillage ? (
                <div>
                  <dt>{text(data.sillage_label, 'الانسيابية')}</dt>
                  <dd>
                    <Dots value={sillage} label={text(data.sillage_label, 'الانسيابية')} />
                  </dd>
                </div>
              ) : null}
              {occasions.length ? (
                <div>
                  <dt>{text(data.occasions_label, 'يناسب')}</dt>
                  <dd className="pf-notes__occ">{occasions.slice(0, 3).join('، ')}</dd>
                </div>
              ) : null}
            </dl>
          ) : null}
          <div className="pf-notes__ctas">
            {id ? (
              <button type="button" className="pf-btn" onClick={() => add('notes', [id], href)}>
                {state.notes === 'done' ? '✓ أضيف للسلة' : text(data.button, 'أضف للسلة')}
              </button>
            ) : (
              <Cta href={href}>{text(data.button, 'تسوّقي القطعة')}</Cta>
            )}
            <Cta href={href} className="pf-link">
              {text(data.more_text, 'تفاصيل القطعة')} ←
            </Cta>
          </div>
        </div>
      </div>
    </Reveal>
  );
}

/* ---------------------------------------------------------------- 10. scent-family filter */

function FamilyFilter({ data }: { data: Bag }) {
  const tabs = rows(data.tabs);
  const limit = num(data.limit, 4, 2, 12);
  const showAll = flag(data.show_all, true);
  const list = useMemo(() => [...(showAll ? [{ name: text(data.all_label, 'الكل'), __all: true } as Bag] : []), ...tabs], [tabs, showAll, data.all_label]);
  const [active, setActive] = useState(0);
  const categories = useStoreCategories();
  const tab = list[Math.min(active, list.length - 1)] ?? {};
  const catIds: number[] = [];
  const keyword = cell(tab, 'keyword') || (tab.__all ? '' : cell(tab, 'name'));
  // One request per active tab: a category, else the latest products filtered by keyword.
  // Ask for the whole first page so products already shown in «الأكثر حضورًا هذا الموسم» can be skipped.
  const query = useStoreProducts(catIds.length ? { source: 'categories', sourceValue: catIds, limit } : { limit: Math.max(limit * 3, 24) });
  const shown = useShownProducts();
  const live = useMemo(() => {
    const all = query.data?.items ?? [];
    if (!shown.ids.size) return all;
    const fresh = all.filter((p) => !shown.ids.has(Number(p.id)));
    // Never repeat a product already shown above, even if that leaves this tab empty.
    return fresh;
  }, [query.data, shown.ids]);
  const { state, add } = useAdd();
  const samples = rows(data.items);
  const items = useMemo(() => {
    if (live.length) {
      const matched = catIds.length || !keyword ? live : live.filter((p) => `${p.name ?? ''} ${plainText((p as unknown as Bag).description)}`.includes(keyword));
      return matched.slice(0, limit).map((p) => {
        const price = productPrice(p);
        return { name: p.name, url: productUrl(p), image: productImage(p), price: price.price, old: price.old, id: p.id, __product: p, __productId: p.id } as Bag;
      });
    }
    // No store products: never show placeholder perfumes.
    void samples;
    return [] as Bag[];
  }, [live, catIds.length, keyword, limit, samples, tab.__all]);
  if (!list.length) return null;
  if (!live.length && !query.isLoading) return null;
  const opts: CardOpts = { notes: flag(data.show_notes, true), conc: true, size: true, style: text(data.card_style, 'arch'), button: text(data.button_text, 'أضف للسلة') };
  return (
    <Reveal className="pf-sec pf-filter">
      <SectionHead eyebrow={text(data.eyebrow)} title={text(data.title)} subtitle={text(data.subtitle)} />
      <div className={`pf-filter__tabs pf-filter__tabs--${text(data.tab_style, 'pills')}`} role="tablist">
        {list.map((row, index) => (
          <button
            key={`${cell(row, 'name')}-${index}`}
            type="button"
            role="tab"
            aria-selected={index === active}
            className={index === active ? 'on' : undefined}
            style={cell(row, 'color') ? ({ ['--pf-tab' as string]: cell(row, 'color') } as CSSProperties) : undefined}
            onClick={() => setActive(index)}
          >
            {cell(row, 'color') ? <i aria-hidden="true" /> : null}
            {cell(row, 'name')}
          </button>
        ))}
      </div>
      {cell(tab, 'caption') ? <p className="pf-filter__caption">{cell(tab, 'caption')}</p> : null}
      <div className="pf-collection__grid pf-filter__grid" style={{ ['--pf-cols' as string]: num(data.columns, 4, 2, 5) }} aria-live="polite">
        {items.length ? (
          items.map((item, index) => {
            const key = String(itemId(item) ?? item.__productId ?? `${active}-${index}`);
            return <PerfumeCard key={key} item={item} index={index} opts={opts} onAdd={add} state={state[key]} />;
          })
        ) : (
          <p className="pf-filter__empty">{query.isLoading ? '…' : text(data.empty_text, 'لا توجد منتجات في هذا القسم حاليًا.')}</p>
        )}
      </div>
      <div className="pf-filter__more">
        <Cta href={cell(tab, 'url') || (keyword ? labelHref(keyword, categories) : text(data.all_url))} className="pf-link">
          {text(data.more_text, 'عرض المزيد من هذا القسم')} ←
        </Cta>
      </div>
    </Reveal>
  );
}

/* ---------------------------------------------------------------- 11. intensity & longevity guide */

function Intensity({ data }: { data: Bag }) {
  const { items: bound } = useBoundItems(rows(data.items), undefined, { limit: 8 });
  const items = liveOnly(bound).map(asCatalogItem);
  const [sort, setSort] = useState<'intensity' | 'longevity' | ''>('');
  const money = useMoney();
  const { state, add } = useAdd();
  const scored = useMemo(
    () =>
      items.map((item, index) => {
        const product = ((item as BoundItem).__product ?? {}) as unknown as Bag;
        const desc = plainText(product.description ?? product.subtitle ?? '');
        const parsed = parseFragrance(product.description);
        const conc = concentrationOf(cell(item, 'name'), desc)?.code ?? '';
        const defaultInt = conc === 'Oud' || conc === 'Extrait' || conc === 'Oil' || conc === 'Bakhoor' ? 4 : conc === 'EDP' ? 4 : 3;
        const defaultLon = conc === 'Oud' || conc === 'Extrait' || conc === 'Oil' ? 5 : conc === 'EDP' || conc === 'Bakhoor' ? 4 : 3;
        const defaultHours = defaultLon >= 5 ? 'ثقيل جدًا' : defaultLon === 4 ? 'ثقيل' : 'متوسط الثقل';
        return {
          item,
          index,
          intensity: num(cell(item, 'intensity_level'), 0, 0, 5) || parsed?.sillage || defaultInt,
          longevity: num(cell(item, 'longevity'), 0, 0, 5) || parsed?.longevity || defaultLon,
          hours: cell(item, 'hours') || defaultHours,
          kind: cell(item, 'kind'),
        };
      }),
    [items],
  );
  const sorted = sort ? [...scored].sort((a, b) => b[sort] - a[sort]) : scored;
  if (!scored.length) return null;
  const scale = splitList(text(data.scale, 'متماسك، قليل الانسيابية، متوازن، انسيابي، انسيابي جدًا'));
  return (
    <Reveal className={`pf-sec pf-intensity pf-tone--${text(data.tone, 'light')}`}>
      <div className="pf-intensity__in">
        <SectionHead
          eyebrow={text(data.eyebrow)}
          title={text(data.title)}
          subtitle={text(data.subtitle)}
          align="split"
          aside={
            <div className="pf-intensity__sort" role="group" aria-label={text(data.sort_label, 'ترتيب')}>
              <span>{text(data.sort_label, 'رتّب حسب')}</span>
              <button type="button" aria-pressed={sort === 'intensity'} className={sort === 'intensity' ? 'on' : undefined} onClick={() => setSort(sort === 'intensity' ? '' : 'intensity')}>
                {text(data.intensity_label, 'الانسيابية')}
              </button>
              <button type="button" aria-pressed={sort === 'longevity'} className={sort === 'longevity' ? 'on' : undefined} onClick={() => setSort(sort === 'longevity' ? '' : 'longevity')}>
                {text(data.longevity_label, 'ثقل القماش')}
              </button>
            </div>
          }
        />
        <ol className="pf-intensity__scale" aria-hidden="true">
          {scale.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <ul className="pf-intensity__list">
          {sorted.map(({ item, index, intensity, longevity, hours, kind }) => {
            const href = hrefOf(cell(item, 'url'));
            const id = itemId(item) ?? (item as BoundItem).__productId;
            const key = String(id ?? index);
            return (
              <li key={key} className="pf-intensity__row">
                <img src={cell(item, 'image') || PHOTOS[(index + 2) % PHOTOS.length]} alt="" width={120} height={160} loading="lazy" />
                <div className="pf-intensity__name">
                  {kind ? <small>{kind}</small> : null}
                  {href ? <a href={href}>{cell(item, 'name')}</a> : <b>{cell(item, 'name')}</b>}
                  {money(cell(item, 'price')) ? <span>{money(cell(item, 'price'))}</span> : null}
                </div>
                <div className="pf-intensity__bar" style={{ ['--pf-level' as string]: intensity / 5 }}>
                  <div className="pf-intensity__bar-head">
                    <span>{text(data.intensity_label, 'الانسيابية')}</span>
                    <em>{scale[Math.max(0, Math.min(scale.length - 1, Math.round((intensity / 5) * scale.length) - 1))] ?? ''}</em>
                  </div>
                  <i />
                </div>
                <div className="pf-intensity__bar pf-intensity__bar--lon" style={{ ['--pf-level' as string]: longevity / 5 }}>
                  <div className="pf-intensity__bar-head">
                    <span>{text(data.longevity_label, 'ثقل القماش')}</span>
                    <em>{hours}</em>
                  </div>
                  <i />
                </div>
                <button type="button" className="pf-add pf-add--sm" aria-label={`أضف ${cell(item, 'name')} للسلة`} onClick={() => add(key, id ? [id] : [], href)}>
                  {state[key] === 'done' ? '✓' : <BagIcon />}
                </button>
              </li>
            );
          })}
        </ul>
        {text(data.note) ? <p className="pf-intensity__note">{text(data.note)}</p> : null}
      </div>
    </Reveal>
  );
}

/* ---------------------------------------------------------------- 12. occasions guide */

function OccasionPicks({ keyword, fallback, limit }: { keyword: string; fallback: Bag[]; limit: number }) {
  const query = useStoreProducts({ limit: 24 });
  const live = query.data?.items ?? [];
  const money = useMoney();
  const { state, add } = useAdd();
  const items: Bag[] = useMemo(() => {
    void fallback;
    if (!live.length) return [];
    const matched = live
      .filter((p) => {
        const profile = parseFragrance((p as unknown as Bag).description);
        return !keyword || (profile?.occasions ?? []).some((o) => o.includes(keyword) || keyword.includes(o));
      })
      .slice(0, limit)
      .map((p) => ({ name: p.name, url: productUrl(p), image: productImage(p), price: productPrice(p).price, __productId: p.id, __product: p }) as Bag);
    // No product tagged for this occasion: show real store products rather than placeholders.
    const pool = matched.length ? matched : live.slice(0, limit).map((p) => ({ name: p.name, url: productUrl(p), image: productImage(p), price: productPrice(p).price, __productId: p.id, __product: p }) as Bag);
    return pool.filter((item) => hrefOf(cell(item, 'url')));
  }, [live, keyword, limit, fallback]);
  if (!items.length) return null;
  return (
    <ul className="pf-occ__picks">
      {items.map((item, index) => {
        const href = hrefOf(cell(item, 'url'));
        const id = itemId(item) ?? (item.__productId as number | undefined);
        const key = String(id ?? index);
        return (
          <li key={key}>
            <img src={cell(item, 'image') || PHOTOS[index % PHOTOS.length]} alt="" width={96} height={128} loading="lazy" />
            <span>
              {href ? <a href={href}>{cell(item, 'name')}</a> : <b>{cell(item, 'name')}</b>}
              <small>{money(cell(item, 'price'))}</small>
            </span>
            <button type="button" className="pf-add pf-add--sm" aria-label={`أضف ${cell(item, 'name')} للسلة`} onClick={() => add(key, id ? [id] : [], href)}>
              {state[key] === 'done' ? '✓' : <BagIcon />}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function Occasions({ data }: { data: Bag }) {
  const list = rows(data.items);
  const [active, setActive] = useState(0);
  const categories = useStoreCategories();
  if (!list.length) return null;
  const row = list[Math.min(active, list.length - 1)];
  const families = splitList(cell(row, 'families'));
  const fallback = rows(data.samples);
  const picks = fallback.filter((p) => !cell(row, 'name') || cell(p, 'occasion').includes(cell(row, 'name'))).slice(0, 3);
  return (
    <Reveal className={`pf-sec pf-occ pf-occ--${text(data.layout, 'tabs')}`}>
      <SectionHead eyebrow={text(data.eyebrow)} title={text(data.title)} subtitle={text(data.subtitle)} />
      <div className="pf-occ__in">
        <div className="pf-occ__nav" role="tablist" aria-label={text(data.title, 'إطلالات لكل مناسبة')}>
          {list.map((item, index) => (
            <button key={`${cell(item, 'name')}-${index}`} type="button" role="tab" aria-selected={index === active} className={index === active ? 'on' : undefined} onClick={() => setActive(index)}>
              <i className={cell(item, 'icon') || 'sicon-star'} aria-hidden="true" />
              <span>
                <b>{cell(item, 'name')}</b>
                {cell(item, 'time') ? <small>{cell(item, 'time')}</small> : null}
              </span>
            </button>
          ))}
        </div>
        <article className="pf-occ__panel" key={active}>
          <div className="pf-occ__media">
            <img src={cell(row, 'image') || PHOTOS[(active * 3 + 1) % PHOTOS.length]} alt="" width={600} height={800} loading="lazy" />
          </div>
          <div className="pf-occ__copy">
            <h3>{cell(row, 'title') || cell(row, 'name')}</h3>
            {cell(row, 'text') ? <p>{cell(row, 'text')}</p> : null}
            {families.length ? (
              <p className="pf-occ__fams">
                <span>{text(data.families_label, 'أقمشة تناسبها')}</span>
                {families.map((fam) => (
                  <a key={fam} href={labelHref(fam, categories) || undefined}>
                    {fam}
                  </a>
                ))}
              </p>
            ) : null}
            {cell(row, 'tip') ? (
              <p className="pf-occ__tip">
                <b>{text(data.tip_label, 'نصيحة ديباج')}</b> {cell(row, 'tip')}
              </p>
            ) : null}
            {flag(data.show_picks, true) ? <OccasionPicks keyword={cell(row, 'keyword') || cell(row, 'name')} fallback={picks} limit={num(data.picks, 3, 1, 4)} /> : null}
            <Cta href={categoryHref(cell(row, 'url'), cell(row, 'keyword') || cell(row, 'name'), categories, active)} className="pf-link">
              {text(data.more_text, 'تسوّقي أزياء المناسبة')} ←
            </Cta>
          </div>
        </article>
      </div>
    </Reveal>
  );
}

export const PLUS_BLOCKS = {
  spotlight: NotesSpotlight,
  'fabric-filter': FamilyFilter,
  'fabric-weight': Intensity,
  occasions: Occasions,
};
