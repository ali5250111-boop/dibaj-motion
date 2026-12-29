import { useEffect, useRef } from 'react';
import { SallaMetadata } from '@salla.sa/twilight-components-react/metadata';

interface ProductMetadataProps {
  /** Extra classes on the wrapper (used for the responsive show/hide). */
  className?: string;
  /** Product ID used to resolve structured metadata values when `<salla-metadata>` stringifies objects. */
  productId?: number;
}

const RAW_OBJECT_RE = /\[object\s+Object\]/;

/**
 * Safely extract human-readable text from Salla metadata values, which may
 * arrive as strings, numbers, localized objects, or arrays of `{ id, name, value }`
 * option objects. Never returns `[object Object]`.
 */
export function formatMetadataValue(value: unknown): string {
  if (value == null) return '';
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return !trimmed || RAW_OBJECT_RE.test(trimmed) ? '' : trimmed;
  }
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) {
    const parts = value.map((entry) => formatMetadataValue(entry)).filter(Boolean);
    return [...new Set(parts)].join('، ');
  }
  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    for (const key of ['name', 'label', 'title', 'value', 'text', 'ar', 'en']) {
      if (key in obj && obj[key] != null) {
        const formatted = formatMetadataValue(obj[key]);
        if (formatted) return formatted;
      }
    }
  }
  return '';
}

/**
 * Walk a Salla metadata API payload (groups -> fields/attributes/items) and
 * map each field name to its clean formatted value.
 */
export function extractMetadataMap(payload: unknown): Map<string, string> {
  const map = new Map<string, string>();
  const visit = (node: unknown) => {
    if (!node) return;
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }
    if (typeof node !== 'object') return;
    const obj = node as Record<string, unknown>;
    const rawName = obj.name ?? obj.label ?? obj.title;
    const rawValue = obj.value ?? obj.values ?? obj.options ?? obj.selected;
    if (typeof rawName === 'string' && rawName.trim() && rawValue != null) {
      const formatted = formatMetadataValue(rawValue);
      if (formatted) map.set(rawName.trim(), formatted);
    }
    for (const key of ['data', 'groups', 'fields', 'attributes', 'items', 'metadata']) {
      if (key in obj && obj[key] != null) visit(obj[key]);
    }
  };
  visit(payload);
  return map;
}

type SallaMetadataApi = {
  product?: { getMetadata?: (id: number) => Promise<unknown> };
  api?: { product?: { getMetadata?: (id: number) => Promise<unknown> } };
};

async function fetchProductMetadataMap(productId: number): Promise<Map<string, string>> {
  if (typeof window === 'undefined' || !productId) return new Map();
  const salla = (window as unknown as { salla?: SallaMetadataApi }).salla;
  const fn = salla?.product?.getMetadata ?? salla?.api?.product?.getMetadata;
  if (typeof fn !== 'function') return new Map();
  try {
    const res = await fn(productId);
    return extractMetadataMap(res);
  } catch {
    return new Map();
  }
}

/**
 * `<SallaMetadata>` (product specs) rendered as collapsible accordion groups.
 *
 * The web component emits static `.s-metadata-box` blocks — this wires
 * click-to-toggle on their `.s-metadata-box-header`s (adds `.is-open` on the
 * box; the open/closed styling lives in `04-components/metadata.scss`) and
 * opens the first group once it appears. A MutationObserver handles the async
 * spec fetch; the click handler is delegated so it survives re-renders.
 *
 * Also sanitizes any `.s-metadata-row-value` where Salla's web component
 * stringified option objects into `[object Object]`: resolves real labels
 * from Salla's metadata API when available, or hides unrenderable rows so
 * raw `[object Object]` never appears to shoppers.
 */
export function ProductMetadata({ className, productId }: ProductMetadataProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const syncExpanded = (header: Element) =>
      header.setAttribute(
        'aria-expanded',
        String(!!header.parentElement?.classList.contains('is-open'))
      );

    let opened = false;
    let resolvedMap: Map<string, string> | null = null;
    let fetchStarted = false;
    let alive = true;

    const sanitizeRows = () => {
      let foundBroken = false;

      root.querySelectorAll<HTMLElement>('.s-metadata-box').forEach((box) => {
        const rows = [...box.querySelectorAll<HTMLElement>('.s-metadata-row')];
        if (!rows.length) return;

        let visibleCount = 0;
        for (const row of rows) {
          const valEl = row.querySelector<HTMLElement>('.s-metadata-row-value');
          const nameEl = row.querySelector<HTMLElement>('.s-metadata-row-name');
          const rawVal = valEl?.textContent ?? '';
          const fieldName = nameEl?.textContent?.trim() ?? '';

          if (RAW_OBJECT_RE.test(rawVal) || row.dataset.invalidMetadata === 'true') {
            const replacement = fieldName && resolvedMap ? resolvedMap.get(fieldName) : '';
            if (replacement && valEl) {
              valEl.textContent = replacement;
              delete row.dataset.invalidMetadata;
              row.style.removeProperty('display');
              visibleCount++;
            } else {
              foundBroken = true;
              row.dataset.invalidMetadata = 'true';
              row.style.display = 'none';
            }
          } else {
            visibleCount++;
          }
        }

        if (visibleCount === 0) {
          box.style.display = 'none';
        } else {
          box.style.removeProperty('display');
        }
      });

      if (foundBroken && !fetchStarted && productId) {
        fetchStarted = true;
        void fetchProductMetadataMap(productId).then((map) => {
          if (!alive) return;
          resolvedMap = map;
          if (map.size > 0) sanitizeRows();
        });
      }
    };

    const setUp = () => {
      sanitizeRows();
      if (!opened) {
        const first = [...root.querySelectorAll<HTMLElement>('.s-metadata-box')].find(
          (box) => box.style.display !== 'none'
        );
        if (first) {
          first.classList.add('is-open');
          opened = true;
        }
      }
      root.querySelectorAll('.s-metadata-box-header').forEach((header) => {
        if (!header.hasAttribute('role')) {
          header.setAttribute('role', 'button');
          header.setAttribute('tabindex', '0');
        }
        syncExpanded(header);
      });
    };

    const observer = new MutationObserver(setUp);
    observer.observe(root, { childList: true, subtree: true });
    setUp();

    const headerOf = (event: Event) => {
      const header = (event.target as HTMLElement).closest('.s-metadata-box-header');
      return header && root.contains(header) ? header : null;
    };
    const toggle = (header: Element) => {
      header.parentElement?.classList.toggle('is-open');
      syncExpanded(header);
    };

    const onClick = (event: MouseEvent) => {
      const header = headerOf(event);
      if (header) toggle(header);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const header = headerOf(event);
      if (!header) return;
      event.preventDefault();
      toggle(header);
    };
    root.addEventListener('click', onClick);
    root.addEventListener('keydown', onKeyDown);

    return () => {
      alive = false;
      observer.disconnect();
      root.removeEventListener('click', onClick);
      root.removeEventListener('keydown', onKeyDown);
    };
  }, [productId]);

  return (
    <div ref={rootRef} className={`product-metadata${className ? ` ${className}` : ''}`}>
      <SallaMetadata />
    </div>
  );
}
