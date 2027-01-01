type Bag = Record<string, unknown>;

export const DEFAULT_BRAND_NAME = 'الديباج للعبايات';
export const DEFAULT_BRAND_DESCRIPTION =
  'الديباج للعبايات متجر سعودي متخصص في العباءات الراقية والجلابيات والأزياء النسائية، نختار أقمشته بعناية من الكريب الملكي والحرير الطبيعي مع توصيل لجميع مدن المملكة.';

type StoreBrandData = {
  name?: unknown;
  description?: unknown;
  slogan?: unknown;
  about?: unknown;
  meta?: { title?: string; description?: string; keywords?: string } | null;
};
type ThemeLike = { settings?: unknown } | null | undefined;

function isBag(value: unknown): value is Bag {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function plain(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;|&#160;|&#xa0;/gi, ' ')
    .replace(/[\u064B-\u065F\u0670\u0640\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '')
    .normalize('NFKC')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** Empty store text, or the placeholder text Salla gives to preview stores. */
export function isPlaceholderStoreText(value: unknown): boolean {
  const text = plain(value);
  if (!text) return true;
  return (
    /متجر\s*تجريبي|المتجر\s*التجريبي/.test(text) ||
    /demo[\s_-]*store/.test(text) ||
    /\btest[\s_-]+(?:store|shop)\b/.test(text) ||
    /^(?:test|testing|demo|تجريبي|متجر\s*اختبار)[\s.!؟?-]*$/.test(text)
  );
}

function settingText(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (Array.isArray(value)) return settingText(value[0]);
  if (isBag(value) && 'value' in value) return settingText(value.value);
  if (isBag(value)) return settingText(value.ar ?? value.en);
  return '';
}

function brandSetting(theme: ThemeLike, key: string, fallback: string): string {
  const settings = isBag(theme?.settings) ? theme.settings : {};
  const value = settingText(settings[key]);
  return isPlaceholderStoreText(value) ? fallback : value;
}

export function brandName(theme?: ThemeLike): string {
  return brandSetting(theme, 'brand_name', DEFAULT_BRAND_NAME);
}

export function brandDescription(theme?: ThemeLike): string {
  return brandSetting(theme, 'brand_description', DEFAULT_BRAND_DESCRIPTION);
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sourceText(value: unknown): unknown {
  if (isBag(value)) return value.ar ?? value.en ?? '';
  return value;
}

export function displayStoreName(store: StoreBrandData | null | undefined, theme?: ThemeLike): string {
  const name = sourceText(store?.name);
  return typeof name === 'string' && !isPlaceholderStoreText(name) ? name : brandName(theme);
}

export function displayStoreDescription(
  store: StoreBrandData | null | undefined,
  theme?: ThemeLike
): string {
  const description = sourceText(store?.description);
  return typeof description === 'string' && !isPlaceholderStoreText(description)
    ? description
    : brandDescription(theme);
}

export function displayStoreDescriptionHtml(
  store: StoreBrandData | null | undefined,
  theme?: ThemeLike
): string {
  const description = sourceText(store?.description);
  return typeof description === 'string' && !isPlaceholderStoreText(description)
    ? description
    : escapeHtml(brandDescription(theme));
}

/** Secondary text (SEO metadata, slogan): empty values stay empty so the engine derives them. */
function cleanSecondary(value: string, fallback: string): string {
  if (!value.trim()) return value;
  return isPlaceholderStoreText(value) ? fallback : value;
}

function writable(object: object, key: string): boolean {
  const descriptor = Object.getOwnPropertyDescriptor(object, key);
  if (!descriptor) return Object.isExtensible(object);
  return descriptor.writable === true || descriptor.set !== undefined;
}

/**
 * Normalize the store once, before any route renders, so engine-rendered pages,
 * page titles, Open Graph tags and seller structured data use the same branding.
 */
export function applyStoreBranding(data: unknown): void {
  if (!isBag(data) || !isBag(data.store)) return;
  const theme = isBag(data.theme) ? data.theme : undefined;
  const store = data.store as StoreBrandData & Bag;
  const name = displayStoreName(store, theme);
  const originalNameIsFallback = isPlaceholderStoreText(sourceText(store.name));
  const descriptionFallback = brandDescription(theme);

  const patch: Bag = {};
  if (store.name !== name) patch.name = name;

  const description = sourceText(store.description);
  const descriptionPlaceholder =
    typeof description === 'string' && plain(description) !== '' && isPlaceholderStoreText(description);
  if (
    descriptionPlaceholder ||
    (originalNameIsFallback && isPlaceholderStoreText(description)) ||
    (description != null && typeof description !== 'string' && isPlaceholderStoreText(description))
  ) {
    patch.description = escapeHtml(descriptionFallback);
  } else if (typeof store.description !== 'string' && typeof description === 'string') {
    patch.description = description;
  }

  for (const key of ['slogan', 'about'] as const) {
    const value = store[key];
    if (typeof value === 'string') {
      const cleaned = cleanSecondary(value, escapeHtml(descriptionFallback));
      if (cleaned !== value) patch[key] = cleaned;
    }
  }

  if (isBag(store.meta)) {
    const meta = { ...store.meta };
    let changed = false;
    for (const [key, fallback] of [
      ['title', name],
      ['description', descriptionFallback],
      ['keywords', name],
    ] as const) {
      const value = meta[key];
      if (typeof value === 'string') {
        const cleaned = cleanSecondary(value, fallback);
        if (cleaned !== value) {
          meta[key] = cleaned;
          changed = true;
        }
      }
    }
    if (changed) patch.meta = meta;
  }

  const keys = Object.keys(patch);
  if (!keys.length) return;
  if (keys.every((key) => writable(store, key))) {
    Object.assign(store, patch);
  } else if (writable(data, 'store')) {
    data.store = { ...store, ...patch };
  }
}

/** Replace placeholder branding in page metadata and JSON-LD, leaving other scripts untouched. */
export function cleanBrandHead<T>(head: T, data: unknown): T {
  if (!isBag(head)) return head;
  const settings = isBag(data) ? data : {};
  const theme = isBag(settings.theme) ? settings.theme : undefined;
  const store = isBag(settings.store) ? (settings.store as StoreBrandData) : undefined;
  const name = displayStoreName(store, theme);
  const description = brandDescription(theme);

  const contains = (value: string) =>
    /متجر\s*تجريبي|المتجر\s*التجريبي|demo[\s_-]*store/i.test(plain(value));

  const clean = (value: string, isDescription = false): string => {
    const fallback = isDescription ? description : name;
    if (isPlaceholderStoreText(value) && plain(value) !== '') {
      // A generic title such as "test" is still a placeholder.
      return fallback;
    }
    if (!contains(value)) return value;
    return value
      .replace(
        /متجر\s*تجريبي(?:\s*[-|–—]\s*demo[\s_-]*store)?|المتجر\s*التجريبي|demo[\s_-]*store/gi,
        () => fallback
      );
  };

  const cleanJson = (value: unknown): unknown => {
    if (typeof value === 'string') return clean(value);
    if (Array.isArray(value)) return value.map(cleanJson);
    if (isBag(value)) {
      return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [
          key,
          typeof item === 'string' ? clean(item, key === 'description') : cleanJson(item),
        ])
      );
    }
    return value;
  };

  const result: Bag = { ...head };
  if (Array.isArray(head.meta)) {
    result.meta = head.meta.map((entry: unknown) => {
      if (!isBag(entry)) return entry;
      const next = { ...entry };
      const key = String(entry.name ?? entry.property ?? '');
      if (typeof entry.title === 'string') next.title = clean(entry.title);
      if (typeof entry.content === 'string' && /title|description|site_name|author|keywords|publisher/i.test(key)) {
        next.content = clean(entry.content, /description/i.test(key));
      }
      return next;
    });
  }
  if (Array.isArray(head.scripts)) {
    result.scripts = head.scripts.map((entry: unknown) => {
      if (!isBag(entry) || entry.type !== 'application/ld+json' || typeof entry.children !== 'string') {
        return entry;
      }
      try {
        const parsed = JSON.parse(entry.children);
        const cleaned = JSON.stringify(cleanJson(parsed));
        if (cleaned === JSON.stringify(parsed)) return entry;
        return { ...entry, children: cleaned.replace(/</g, '\\u003c') };
      } catch {
        return entry;
      }
    });
  }
  return result as T;
}
