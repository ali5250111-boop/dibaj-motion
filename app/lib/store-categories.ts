
import { useEffect, useState } from 'react';
import { category } from '@salla.sa/twilight-theme-engine/api/category';
import { hrefOf, isSearchUrl, type Bag } from './store-bind';

export type StoreCategory = { id?: number | string; name: string; url: string };

let cache: Promise<StoreCategory[]> | null = null;

function flatten(list: unknown, out: StoreCategory[] = []): StoreCategory[] {
  if (!Array.isArray(list)) return out;
  for (const row of list) {
    if (!row || typeof row !== 'object') continue;
    const bag = row as Bag;
    const name = String(bag.name ?? bag.title ?? '').trim();
    const url = typeof bag.url === 'string' ? bag.url : '';
    if (name && url && url !== '#' && !isSearchUrl(url)) out.push({ id: bag.id as number | string | undefined, name, url });
    flatten(bag.sub_categories, out);
    if (bag.items !== bag.sub_categories) flatten(bag.items, out);
  }
  return out;
}

function loadCategories(): Promise<StoreCategory[]> {
  if (!cache) {
    const opts = category.queries.list() as { queryFn?: (ctx?: unknown) => Promise<unknown> };
    cache = Promise.resolve()
      .then(() => (typeof opts.queryFn === 'function' ? opts.queryFn({}) : category.list()))
      .then((res) => {
        const bag = res as { data?: unknown } | unknown[];
        return flatten(Array.isArray(bag) ? bag : (bag as { data?: unknown })?.data);
      })
      .catch(() => {
        cache = null;
        return [] as StoreCategory[];
      });
  }
  return cache;
}

let loaded: StoreCategory[] | null = null;

/**
 * The store's real categories (parents and children), loaded once per page.
 * `ready` is false until the list is known; it is always false during the server
 * render and the hydration pass, so both render the same markup.
 */
export function useStoreCategories(): { categories: StoreCategory[]; ready: boolean } {
  const [state, setState] = useState<{ categories: StoreCategory[]; ready: boolean }>({ categories: [], ready: false });
  useEffect(() => {
    let cancelled = false;
    if (loaded) {
      setState({ categories: loaded, ready: true });
      return;
    }
    loadCategories().then((rows) => {
      loaded = rows;
      if (!cancelled) setState({ categories: rows, ready: true });
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return state;
}

/** Arabic-insensitive normalisation for matching a label to a category name. */
export function normalizeLabel(value: string): string {
  return value
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

const bare = (word: string) => (word.startsWith('ال') && word.length > 3 ? word.slice(2) : word);

function words(value: string): string[] {
  return normalizeLabel(value).split(' ').filter(Boolean).map(bare);
}

/** Best real category for a label such as «العود» or «دهن عود»; undefined when none relates. */
export function matchCategory(label: string, categories: StoreCategory[]): StoreCategory | undefined {
  const want = words(label);
  if (!want.length || !categories.length) return undefined;
  const wantText = want.join(' ');
  let best: { cat: StoreCategory; score: number } | undefined;
  for (const cat of categories) {
    const have = words(cat.name);
    if (!have.length) continue;
    const haveText = have.join(' ');
    let score = 0;
    if (haveText === wantText) score = 100;
    else if (have.some((w) => want.includes(w))) score = 60 + have.filter((w) => want.includes(w)).length;
    else if (want.some((w) => w.length >= 3 && have.some((h) => h.includes(w) || w.includes(h)))) score = 30;
    if (score && (!best || score > best.score)) best = { cat, score };
  }
  return best?.cat;
}

/** Label from a /search?q=... link, decoded. */
export function searchTerm(url: string): string {
  const m = /[?&](?:q|keyword|search)=([^&#]*)/.exec(url);
  if (!m) return '';
  try {
    return decodeURIComponent(m[1].replace(/\+/g, ' '));
  } catch {
    return m[1];
  }
}

/**
 * Turn a category-ish link into a real store category page.
 * - A real (non-search) URL set by the merchant is kept.
 * - A /search?q=... link or an empty link is replaced by the matching store category,
 *   else by the category at the same position, so it opens a real category page.
 * - While the category list is still unknown the link is withheld (no search link
 *   is emitted); when the store has no categories, a search link stays as last resort.
 */
export function categoryHref(url: unknown, label: string, store: { categories: StoreCategory[]; ready: boolean }, index = 0): string {
  const current = hrefOf(url);
  if (current && !isSearchUrl(current) && !current.startsWith('#')) return current;
  const { categories, ready } = store;
  if (!ready) return '';
  if (!categories.length) return current;
  const term = label || searchTerm(current);
  const hit = matchCategory(term, categories) ?? (current ? matchCategory(searchTerm(current), categories) : undefined);
  return (hit ?? categories[index % categories.length]).url;
}

/** Link for a free label (a scent family name) — a matching category, else a search as last resort. */
export function labelHref(label: string, store: { categories: StoreCategory[]; ready: boolean }, index = 0): string {
  const href = categoryHref('', label, store, index);
  if (href) return href;
  return store.ready && !store.categories.length ? `/search?q=${encodeURIComponent(label)}` : '';
}

/** Category cards: merchant-picked categories keep their own URLs; default rows point at real categories. */
export function linkCategoryCards<T extends Bag>(items: T[], store: { categories: StoreCategory[]; ready: boolean }, labelOf: (item: T) => string, urlOf: (item: T) => string): T[] {
  return items.map((item, index) => ({ ...item, url: categoryHref(urlOf(item), labelOf(item), store, index) }));
}

/**
 * "View all" link of a product section: a real URL set by the merchant is kept;
 * the default /search?q=... (or an empty link) opens the store's all-products page.
 */
export function viewAllHref(url: unknown): string {
  const current = hrefOf(url);
  if (current && !isSearchUrl(current)) return current;
  return '/products';
}
