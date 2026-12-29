/**
 * وقار للعطور والعود — fragrance helpers shared by the home sections and the product page.
 *
 * Salla products have no "notes" field, so the merchant writes them in the product
 * description, one per line, in Arabic or English:
 *
 *   المقدمة: برغموت، زعفران، هيل        (Top: bergamot, saffron)
 *   القلب: ورد طائفي، عود كمبودي         (Heart: …)
 *   القاعدة: عنبر، مسك، صندل             (Base: …)
 *   الثبات: 5      الفوحان: 4            (Longevity / Sillage, 1–5 or عالٍ/متوسط/خفيف)
 *   المناسبة: مساء، شتاء، مناسبات        (Occasion)
 *
 * Nothing is invented: when a product has no such lines the pyramid simply isn't shown.
 */
export type FragranceProfile = {
  top: string[];
  heart: string[];
  base: string[];
  longevity: number;
  sillage: number;
  occasions: string[];
};

const KEYS: Record<keyof FragranceProfile, string[]> = {
  top: ['المقدمة', 'النفحات العليا', 'الافتتاحية', 'top notes', 'top', 'head'],
  heart: ['القلب', 'النفحات الوسطى', 'heart notes', 'heart', 'middle'],
  base: ['القاعدة', 'النفحات الأساسية', 'base notes', 'base'],
  longevity: ['الثبات', 'longevity'],
  sillage: ['الفوحان', 'الانتشار', 'sillage', 'projection'],
  occasions: ['المناسبة', 'المناسبات', 'occasion', 'occasions'],
};

const LEVEL_WORDS: [RegExp, number][] = [
  [/(عال[ٍي]? جدا|قوي جدا|very high|beast)/i, 5],
  [/(عال|قوي|high|strong|long)/i, 4],
  [/(متوسط|moderate|medium)/i, 3],
  [/(خفيف|ضعيف|light|soft|low)/i, 2],
];

/** Strip tags/entities so a rich-text description can be scanned line by line. */
export function plainText(html: unknown): string {
  if (typeof html !== 'string') return '';
  return html
    .replace(/<\s*(br|\/p|\/div|\/li|\/h\d)\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#?\w+;/g, ' ');
}

export function splitList(value: string): string[] {
  return value
    .split(/[،,;|/]+/)
    .map((part) => part.replace(/[.\s]+$/, '').trim())
    .filter(Boolean)
    .slice(0, 8);
}

function level(value: string): number {
  const n = Number(value.replace(/[^\d.]/g, '').replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))));
  if (Number.isFinite(n) && n > 0) return Math.max(1, Math.min(5, n > 5 ? Math.round(n / 2) : Math.round(n)));
  const hit = LEVEL_WORDS.find(([re]) => re.test(value));
  return hit ? hit[1] : 0;
}

export function parseFragrance(description: unknown): FragranceProfile | null {
  const text = plainText(description).replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  const profile: FragranceProfile = { top: [], heart: [], base: [], longevity: 0, sillage: 0, occasions: [] };
  for (const raw of text.split(/\n|\r/)) {
    const line = raw.trim().replace(/^[-•*·\s]+/, '');
    const m = line.match(/^([^:：]{2,24})[:：]\s*(.+)$/);
    if (!m) continue;
    const label = m[1].trim().toLowerCase();
    const value = m[2].trim();
    (Object.keys(KEYS) as (keyof FragranceProfile)[]).forEach((key) => {
      if (!KEYS[key].some((k) => label === k || label.startsWith(k))) return;
      if (key === 'longevity' || key === 'sillage') profile[key] = level(value);
      else if (!profile[key].length) profile[key] = splitList(value);
    });
  }
  const has = profile.top.length + profile.heart.length + profile.base.length;
  return has || profile.longevity || profile.sillage ? profile : null;
}

const CONCENTRATIONS: [RegExp, string, string][] = [
  [/(eau de parfum|\bedp\b|أو دو بارفان|او دو بارفان|او دو بارفيوم|ماء العطر)/i, 'EDP', 'أو دو بارفان'],
  [/(eau de toilette|\bedt\b|أو دو تواليت|او دو تواليت)/i, 'EDT', 'أو دو تواليت'],
  [/(extrait|اكستريت|خلاصة عطر|\bparfum\b|بارفان)/i, 'Extrait', 'خلاصة عطر'],
  [/(دهن|perfume oil|attar|عطر زيتي|\boil\b)/i, 'Oil', 'دهن عطري'],
  [/(بخور|bakhoor|bukhoor|incense|معمول)/i, 'Bakhoor', 'بخور'],
  [/(عود|oud|agarwood)/i, 'Oud', 'عود'],
];

export function concentrationOf(...texts: unknown[]): { code: string; label: string } | null {
  const joined = texts.filter((t) => typeof t === 'string').join(' ');
  const hit = CONCENTRATIONS.find(([re]) => re.test(joined));
  return hit ? { code: hit[1], label: hit[2] } : null;
}

/** "100 مل" / "50ml" / "12 تولة" / "3 غرام" → { amount, unit } */
export function sizeOf(...texts: unknown[]): { amount: number; unit: string } | null {
  const joined = texts
    .filter((t) => typeof t === 'string')
    .join(' ')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  const m = joined.match(/(\d+(?:\.\d+)?)\s*(مل|ml|مللي|تولة|tola|غرام|جرام|جم|g\b|gm)/i);
  if (!m) return null;
  const unit = /تولة|tola/i.test(m[2]) ? 'تولة' : /غرام|جرام|جم|g/i.test(m[2]) ? 'غ' : 'مل';
  return { amount: Number(m[1]), unit };
}

/** Price per unit (e.g. per ml) — a genuinely useful comparison for perfume shoppers. */
export function pricePerUnit(price: unknown, size: { amount: number; unit: string } | null): string {
  const p = Number(price);
  if (!size || !Number.isFinite(p) || p <= 0 || size.amount <= 0) return '';
  const per = p / size.amount;
  return `${per < 10 ? per.toFixed(2) : Math.round(per)} ر.س / ${size.unit}`;
}
