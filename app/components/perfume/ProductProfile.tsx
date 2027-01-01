/**
 * Product page "fragrance profile": notes pyramid (top / heart / base), longevity and
 * sillage meters, occasions, concentration + size + price per ml, gift wrapping with a
 * card message, and "pairs well with" suggestions. Everything is read from the real
 * product; sections without data are hidden. Each part has its own theme setting.
 */
import { useState } from 'react';
import type { Product } from '@salla.sa/twilight-theme-engine/types';
import { addToCart, productImage, productPrice, productUrl, useStoreProducts } from '../../lib/store-bind';
import { parseFragrance, pricePerUnit, sizeOf } from './fragrance';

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

function Meter({ label, value, low, high }: { label: string; value: number; low: string; high: string }) {
  return (
    <div className="pf-meter" role="meter" aria-label={label} aria-valuemin={1} aria-valuemax={5} aria-valuenow={value}>
      <span className="pf-meter__label">{label}</span>
      <span className="pf-meter__bar">
        {[1, 2, 3, 4, 5].map((n) => (
          <i key={n} className={n <= value ? 'on' : undefined} />
        ))}
      </span>
      <span className="pf-meter__ends">
        <small>{low}</small>
        <small>{high}</small>
      </span>
    </div>
  );
}

function Pairs({ title, exclude }: { title: string; exclude?: number }) {
  const { data } = useStoreProducts({ limit: 5 });
  const items = (data?.items ?? []).filter((item) => item.id !== exclude).slice(0, 4);
  if (items.length < 2) return null;
  return (
    <aside className="pf-pairs" aria-label={title}>
      <h3>{title}</h3>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <a href={productUrl(item) || undefined}>
              {productImage(item) ? <img src={productImage(item)} alt="" width={120} height={160} loading="lazy" /> : <span className="pf-pairs__ph" />}
              <b>{item.name}</b>
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}

export function FragranceProfilePanel({ product, settings }: { product: Product; settings: Bag }) {
  const bag = product as unknown as Bag;
  const description = text(bag.description) || text(bag.subtitle);
  const profile = flag(settings.dibaj_pp_details, true) ? parseFragrance(description) : null;
  const fabric = parseFragrance(description)?.top[0];
  const conc = fabric ? { label: fabric, code: '' } : null;
  const size = sizeOf(product.name, text(bag.subtitle), description);
  const perMl = pricePerUnit(productPrice(product).price, size);
  const showFacts = flag(settings.dibaj_pp_facts, true) && (conc || size);
  const showGift = flag(settings.dibaj_pp_gift, true);
  const [message, setMessage] = useState(text(settings.gift_default_message, 'هدية أنيقة تليق بكِ'));
  const [state, setState] = useState<'' | 'busy' | 'done'>('');
  const wrap = async () => {
    if (state === 'busy' || !product.id) return;
    setState('busy');
    const ok = await addToCart([product.id], 1, message ? `تغليف هدية: ${message}` : 'تغليف هدية');
    setState(ok ? 'done' : '');
  };
  const tiers: [string, string, string[]][] = profile
    ? ([
        ['top', text(settings.dibaj_pp_fabric_label, 'الخامة'), profile.top],
        ['heart', text(settings.dibaj_pp_cut_label, 'القَصّة'), profile.heart],
        ['base', text(settings.dibaj_pp_care_label, 'العناية'), profile.base],
      ] as [string, string, string[]][]).filter(([, , notes]) => notes.length)
    : [];

  return (
    <div className="pf-profile">
      {showFacts ? (
        <dl className="pf-facts">
          {conc ? (
            <div>
              <dt>الخامة</dt>
              <dd>
                {conc.label}
              </dd>
            </div>
          ) : null}
          {size ? (
            <div>
              <dt>الحجم</dt>
              <dd>
                {size.amount} {size.unit}
              </dd>
            </div>
          ) : null}
          {perMl ? (
            <div>
              <dt>سعر الوحدة</dt>
              <dd>{perMl}</dd>
            </div>
          ) : null}
        </dl>
      ) : null}

      {tiers.length ? (
        <section className="pf-pyramid" aria-label={text(settings.dibaj_pp_title, 'تفاصيل القماش والتصميم')}>
          <h3>{text(settings.dibaj_pp_title, 'تفاصيل القماش والتصميم')}</h3>
          <ol>
            {tiers.map(([key, label, notes]) => (
              <li key={key} className={`pf-pyramid__tier pf-pyramid__tier--${key}`}>
                <span className="pf-pyramid__label">{label}</span>
                <span className="pf-pyramid__notes">
                  {notes.map((note) => (
                    <em key={note}>{note}</em>
                  ))}
                </span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {profile && (profile.longevity || profile.sillage) ? (
        <div className="pf-meters">
          {profile.longevity ? <Meter label="ثقل القماش" value={profile.longevity} low="خفيف" high="ثقيل" /> : null}
          {profile.sillage ? <Meter label="الانسيابية" value={profile.sillage} low="متماسك" high="انسيابي جدًا" /> : null}
        </div>
      ) : null}

      {profile?.occasions.length ? (
        <p className="pf-occasions">
          <span>يناسب:</span>
          {profile.occasions.map((occasion) => (
            <em key={occasion}>{occasion}</em>
          ))}
        </p>
      ) : null}

      {showGift ? (
        <div className="pf-giftwrap">
          <div>
            <h3>{text(settings.dibaj_pp_gift_title, 'غلّفيها هدية')}</h3>
            <p>{text(settings.dibaj_pp_gift_text, 'نغلّف القطعة في صندوق ديباج الفاخر مع بطاقة إهداء أنيقة.')}</p>
          </div>
          <textarea maxLength={120} value={message} onChange={(event) => setMessage(event.target.value)} aria-label="رسالة البطاقة" />
          <button type="button" className="pf-btn pf-btn--gold" disabled={state === 'busy'} onClick={wrap}>
            {state === 'done' ? '✓ أُضيف مع التغليف' : state === 'busy' ? '…' : 'أضف للسلة مع تغليف هدية'}
          </button>
        </div>
      ) : null}

      {flag(settings.dibaj_pp_pairs, true) ? <Pairs title={text(settings.dibaj_pp_pairs_title, 'يُنسّق معها')} exclude={product.id} /> : null}
    </div>
  );
}
