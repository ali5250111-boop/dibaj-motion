/**
 * Bind custom home-block cards to the store's real catalogue.
 *
 * Custom sections used to ship hardcoded names, photos and `href="#"`, so a
 * click sent the shopper back to the home page and "add to cart" did nothing.
 * These helpers load the merchant's products (and optional picker ids) through
 * the Twilight product API and expose a cart helper that talks to the Salla SDK.
 */
import { useEffect, useMemo, useState } from 'react';
import { product, type ProductsListSource } from '@salla.sa/twilight-theme-engine/api/product';
import type { Product } from '@salla.sa/twilight-theme-engine/types';

export type Bag = Record<string, unknown>;

/** A dropdown-list / picker value as the theme editor may send it. */
type PickerValue = string | number | { id?: unknown; value?: unknown; key?: unknown } | PickerValue[] | null | undefined;

export function pickerIds(value: unknown): number[] {
  const out: number[] = [];
  const walk = (entry: PickerValue) => {
    if (entry == null || entry === '') return;
    if (Array.isArray(entry)) {
      entry.forEach(walk);
      return;
    }
    if (typeof entry === 'object') {
      walk((entry.id ?? entry.value ?? entry.key) as PickerValue);
      return;
    }
    const n = Number(entry);
    if (Number.isFinite(n) && n > 0) out.push(n);
  };
  walk(value as PickerValue);
  return [...new Set(out)];
}

function cell(item: Bag, key: string): string {
  if (key in item) return String(item[key] ?? '');
  const hit = Object.keys(item).find((name) => name.endsWith(`.${key}`));
  return hit ? String(item[hit] ?? '') : '';
}

/** Best-effort URL / image / price from a Twilight product payload. */
export function productUrl(item: Product | undefined | null): string {
  if (!item) return '';
  const bag = item as unknown as Bag;
  const url = bag.url ?? bag.html_url ?? (bag.slug ? `/${bag.slug}` : '');
  return typeof url === 'string' && url && url !== '#' ? url : '';
}

export function productImage(item: Product | undefined | null): string {
  if (!item) return '';
  const bag = item as unknown as Bag;
  const image = bag.image ?? bag.thumbnail ?? bag.promotion_image;
  if (typeof image === 'string') return image;
  if (image && typeof image === 'object') {
    const rec = image as Bag;
    const url = rec.url ?? rec.src ?? rec.thumbnail;
    if (typeof url === 'string') return url;
  }
  const images = bag.images;
  if (Array.isArray(images) && images[0]) return productImage({ image: images[0] } as unknown as Product);
  return '';
}

export function productPrice(item: Product | undefined | null): { price: string; old: string } {
  if (!item) return { price: '', old: '' };
  const bag = item as unknown as Bag;
  // \`price\` is what the shopper pays now; \`regular_price\` is the price before the discount.
  const money = (value: unknown): string => {
    if (value == null || value === '') return '';
    if (typeof value === 'object') return money((value as Bag).amount ?? (value as Bag).value);
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? String(value) : '';
  };
  const current = money(bag.price) || money(bag.sale_price) || money(bag.regular_price);
  const regular = money(bag.regular_price);
  const onSale = bag.is_on_sale === true || bag.is_on_sale === 1 || bag.is_on_sale === '1' || bag.has_special_price === true;
  const old = onSale && regular && Number(regular) > Number(current) ? regular : '';
  return { price: current, old };
}

export function itemId(item: Bag): number | undefined {
  const raw = cell(item, 'product_id') || cell(item, 'id') || cell(item, 'product');
  const n = Number(String(raw).replace(/[^\d]/g, ''));
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

/**
 * Load store products. When the merchant picked specific ones in the block,
 * those are requested; otherwise the latest products fill the section.
 */
export function useStoreProducts(input?: { ids?: number[]; limit?: number; source?: ProductsListSource; sourceValue?: number[] }) {
  const ids = input?.ids ?? [];
  const limit = input?.limit ?? 12;
  const source: ProductsListSource = ids.length ? 'selected' : (input?.source ?? 'latest');
  const sourceValue = ids.length ? ids : input?.sourceValue;
  const key = `${source}|${ids.join(',')}|${limit}|${(sourceValue ?? []).join(',')}`;
  const [data, setData] = useState<{ items: Product[] } | undefined>();
  const [isLoading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const opts = product.queries.list({
      source,
      sourceValue,
      perPage: Math.max(limit, ids.length || 0, 8),
    }) as { queryFn?: (ctx?: unknown) => Promise<unknown> };
    if (typeof opts.queryFn !== 'function') return;
    setLoading(true);
    Promise.resolve()
      .then(() => opts.queryFn?.({}))
      .then((res) => {
        if (cancelled) return;
        const bag = res as { items?: Product[]; data?: Product[] } | Product[] | undefined;
        const items = Array.isArray(bag) ? bag : (bag?.items ?? bag?.data ?? []);
        setData({ items: Array.isArray(items) ? items : [] });
      })
      .catch(() => {
        if (!cancelled) setData({ items: [] });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [key]);

  return { data, isLoading };
}

export type BoundItem = Bag & {
  __product?: Product;
  /** True when the editor row behind this card was a placeholder (defaults), not a merchant-linked row. */
  __fromSample?: boolean;
  __productId?: number;
  __url: string;
  __image: string;
  __price: string;
  __old: string;
  __name: string;
};

/** Fields that describe a placeholder row; they must never be shown on a real store product. */
const SAMPLE_META = ['notes', 'concentration', 'size', 'badge', 'family', 'occasion', 'intensity', 'intensity_level', 'longevity', 'hours', 'kind', 'old', 'price', 'image', 'url', 'name', 'title'];

function fieldKey(item: Bag, key: string): string | undefined {
  if (key in item) return key;
  return Object.keys(item).find((name) => name.endsWith('.' + key));
}

/** A storefront search link is not a product or category page. */
export function isSearchUrl(url: string): boolean {
  return /(^|\/)search(\?|$)/.test(url) || /[?&]q=/.test(url);
}

/**
 * A placeholder row: flagged __sample, or never linked to a real product
 * (no Salla product id and no real product URL).
 */
export function isSampleRow(item: Bag): boolean {
  if (item.__sample) return true;
  if (itemId(item)) return false;
  const url = hrefOf(cell(item, 'url'));
  return !url || isSearchUrl(url);
}

/** Copy of a row without its placeholder metadata. */
function withoutSampleMeta(item: Bag): Bag {
  const out: Bag = { ...item };
  for (const key of SAMPLE_META) {
    const hit = fieldKey(out, key);
    if (hit) delete out[hit];
  }
  delete out.__sample;
  return out;
}

function fromProduct(picked: Product, row: Bag = {}): BoundItem {
  const money = productPrice(picked);
  const sample = isSampleRow(row);
  // Placeholder rows lend nothing to the real product; a merchant row linked to a
  // product may still carry its own descriptive fields (notes, badge...).
  const base = sample ? withoutSampleMeta(row) : { ...row };
  return {
    ...base,
    __fromSample: sample,
    __product: picked,
    __productId: picked.id,
    __url: productUrl(picked),
    __image: productImage(picked),
    __price: money.price,
    __old: money.old,
    __name: picked.name || (sample ? '' : cell(row, 'name') || cell(row, 'title')),
  };
}

/**
 * Pair each collection row with a real store product (by id, then by position),
 * then append the store's remaining products so the section shows the real
 * catalogue even when the merchant left the rows empty.
 *
 * Without store products nothing is returned: placeholder rows are never
 * rendered as product cards (on the server or in the browser).
 */
export function bindItems(items: Bag[], products: Product[], limit = 12): BoundItem[] {
  if (!products.length) return [];
  const used = new Set<number>();
  const bound: BoundItem[] = [];
  const seen = new Set<number>();
  const push = (picked: Product, row: Bag) => {
    if (seen.has(picked.id)) return;
    seen.add(picked.id);
    bound.push(fromProduct(picked, row));
  };

  items.forEach((item) => {
    const id = itemId(item);
    let picked: Product | undefined;
    if (id) {
      picked = products.find((row) => row.id === id);
      // A row that names a product the store did not return is dropped, not re-pointed.
      if (!picked) return;
    } else {
      picked = products.find((row) => !used.has(row.id));
    }
    if (!picked) return;
    used.add(picked.id);
    push(picked, item);
  });

  for (const picked of products) {
    if (bound.length >= limit) break;
    if (!used.has(picked.id)) push(picked, {});
  }
  return bound;
}

export function useBoundItems(
  items: Bag[],
  picker?: unknown,
  options?: { limit?: number; source?: ProductsListSource; sourceValue?: number[] },
): { items: BoundItem[]; loading: boolean; hasStore: boolean } {
  const ids = pickerIds(picker);
  const itemIds = items.map(itemId).filter((id): id is number => !!id);
  const allIds = [...new Set([...ids, ...itemIds])];
  const query = useStoreProducts({ ids: allIds, limit: options?.limit ?? Math.max(items.length, 8), source: options?.source, sourceValue: options?.sourceValue });
  const products = query.data?.items ?? [];
  const limit = options?.limit ?? Math.max(items.length, 8);
  const bound = useMemo(() => realProductsOnly(bindItems(items, products, Math.max(limit, 10))), [items, products, limit]);
  return { items: bound, loading: query.isLoading, hasStore: products.length > 0 };
}

/** Categories the theme editor already resolved (dropdown `source: "categories"`). */
export function resolvedCategories(value: unknown): Array<{ name: string; url: string; image: string; id?: number }> {
  if (!Array.isArray(value)) return [];
  const out: Array<{ name: string; url: string; image: string; id?: number }> = [];
  for (const row of value) {
    if (!row || typeof row !== 'object') continue;
    const bag = row as Bag;
    const name = String(bag.name ?? bag.title ?? bag.label ?? '');
    const url = String(bag.url ?? bag.html_url ?? '');
    const image = typeof bag.image === 'string' ? bag.image : productImage(bag as unknown as Product);
    const id = Number(bag.id);
    if (!name && !url) continue;
    out.push({ name, url: url && url !== '#' ? url : '', image, id: Number.isFinite(id) && id > 0 ? id : undefined });
  }
  return out;
}

type SallaCart = {
  ready?: Promise<unknown>;
  cart?: {
    add?: (payload: Record<string, unknown>) => Promise<unknown>;
    addItem?: (payload: Record<string, unknown>) => Promise<unknown>;
  };
};

/** Add one or more real products to the cart through the Salla storefront SDK. */
export async function addToCart(ids: number[], quantity = 1, notes?: string): Promise<boolean> {
  const unique = [...new Set(ids.filter((id) => Number.isFinite(id) && id > 0))];
  if (!unique.length || typeof window === 'undefined') return false;
  const salla = (window as unknown as { salla?: SallaCart }).salla;
  const cart = salla?.cart;
  const add = cart?.add ?? cart?.addItem;
  if (!add) return false;
  try {
    if (salla?.ready) await salla.ready;
    for (const id of unique) {
      const payload: Record<string, unknown> = { id, product_id: id, quantity };
      if (notes) payload.notes = notes;
      await add.call(cart, payload);
    }
    return true;
  } catch {
    return false;
  }
}


export function hrefOf(...candidates: unknown[]): string {
  for (const value of candidates) {
    if (typeof value === 'string' && value && value !== '#') return value;
  }
  return '';
}

export function isLiveStore(): boolean {
  return typeof window !== 'undefined' && !!(window as unknown as { salla?: unknown }).salla;
}

/** Flatten a bound product so existing `cell(item, 'name'|'url'|...)` reads work. */
export function asCatalogItem(item: BoundItem): Bag {
  if (item.__product) {
    // Bound to a real product: name, link, photo and prices come only from that product.
    const id = item.__productId ?? item.__product.id;
    return {
      ...item,
      name: item.__name,
      title: item.__name,
      url: item.__url,
      image: item.__image,
      price: item.__price,
      old: item.__old,
      id,
      product_id: id,
    };
  }
  return {
    ...item,
    name: item.__name || cell(item, 'name') || cell(item, 'title'),
    title: item.__name || cell(item, 'title') || cell(item, 'name'),
    url: item.__url || hrefOf(cell(item, 'url')),
    image: item.__image || cell(item, 'image'),
    price: item.__price || cell(item, 'price'),
    old: item.__old || cell(item, 'old'),
    id: item.__productId ?? item.id,
  };
}

/** Merchant-picked categories, else the section's own rows (dummy `#` links stripped). */
export function bindCategories(picker: unknown, fallback: Bag[] = []): Bag[] {
  const picked = resolvedCategories(picker);
  if (picked.length) {
    return picked.map((row, index) => {
      const base = fallback[index] || {};
      return {
        ...base,
        title: row.name || cell(base, 'title') || cell(base, 'name'),
        name: row.name || cell(base, 'name') || cell(base, 'title'),
        url: row.url,
        image: row.image || cell(base, 'image'),
        id: row.id,
      };
    });
  }
  return fallback.map((row) => ({
    ...row,
    url: hrefOf(cell(row, 'url')),
    title: cell(row, 'title') || cell(row, 'name'),
    name: cell(row, 'name') || cell(row, 'title'),
  }));
}

/** Keep only cards bound to a real store product that has its own product page. */
export function realProductsOnly<T extends Bag>(items: T[]): T[] {
  return items.filter((item) => {
    const bound = item as BoundItem;
    if (!bound.__product) return false;
    const url = hrefOf(bound.__url, cell(item, 'url'));
    return !!url && !isSearchUrl(url);
  });
}

/**
 * Hide placeholder product cards everywhere (server render and browser).
 * Only cards that belong to a real store product are kept.
 */
export function liveOnly<T extends Bag>(items: T[]): T[] {
  return realProductsOnly(items);
}

/** Read a twilight setting whether it arrives as a raw value or `{ value }`. */
export function settingValue(value: unknown, fallback = ''): string {
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'number') return String(value);
  if (typeof value === 'string' && value) return value;
  if (value && typeof value === 'object' && 'value' in (value as object)) {
    return settingValue((value as { value?: unknown }).value, fallback);
  }
  return fallback;
}
