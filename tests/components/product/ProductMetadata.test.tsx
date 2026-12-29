import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import {
  ProductMetadata,
  formatMetadataValue,
  extractMetadataMap,
} from '../../../app/components/product/ProductMetadata';

// `<salla-metadata>` renders plain-div spec groups: a header and its rows per box.
vi.mock('@salla.sa/twilight-components-react/metadata', () => ({
  SallaMetadata: () => (
    <div>
      {['Size', 'Material'].map((title) => (
        <div key={title} className="s-metadata-box">
          <div className="s-metadata-box-header">{title}</div>
          <div className="s-metadata-row">
            <p className="s-metadata-row-name">Name</p>
            <p className="s-metadata-row-value">Value</p>
          </div>
        </div>
      ))}
    </div>
  ),
}));

const headers = (container: HTMLElement) => [
  ...container.querySelectorAll<HTMLElement>('.s-metadata-box-header'),
];

describe('ProductMetadata accordion', () => {
  it('makes every group header a keyboard-reachable button that says whether it is open', () => {
    const { container } = render(<ProductMetadata />);

    for (const header of headers(container)) {
      expect(header.getAttribute('role')).toBe('button');
      expect(header.tabIndex).toBe(0);
    }
    // The first group opens by itself.
    expect(headers(container).map((h) => h.getAttribute('aria-expanded'))).toEqual([
      'true',
      'false',
    ]);
  });

  it('opens and closes a group with Enter and Space', () => {
    const { container } = render(<ProductMetadata />);
    const second = headers(container)[1];

    fireEvent.keyDown(second, { key: 'Enter' });
    expect(second.parentElement!.classList.contains('is-open')).toBe(true);
    expect(second.getAttribute('aria-expanded')).toBe('true');

    // Space must not also scroll the page.
    const space = fireEvent.keyDown(second, { key: ' ' });
    expect(space).toBe(false);
    expect(second.parentElement!.classList.contains('is-open')).toBe(false);
    expect(second.getAttribute('aria-expanded')).toBe('false');
  });

  it('keeps aria-expanded in step with a mouse click', () => {
    const { container } = render(<ProductMetadata />);
    const first = headers(container)[0];

    fireEvent.click(first);

    expect(first.parentElement!.classList.contains('is-open')).toBe(false);
    expect(first.getAttribute('aria-expanded')).toBe('false');
  });

  it('ignores other keys', () => {
    const { container } = render(<ProductMetadata />);
    const second = headers(container)[1];

    fireEvent.keyDown(second, { key: 'a' });

    expect(second.getAttribute('aria-expanded')).toBe('false');
  });

  it('wires groups the component renders later, after its async spec fetch', async () => {
    const { container } = render(<ProductMetadata />);
    const box = document.createElement('div');
    box.className = 's-metadata-box';
    box.innerHTML = '<div class="s-metadata-box-header">Weight</div>';
    container.querySelector('.product-metadata > div')!.appendChild(box);

    // MutationObserver callbacks run as a microtask.
    await Promise.resolve();

    const late = box.querySelector<HTMLElement>('.s-metadata-box-header')!;
    expect(late.getAttribute('role')).toBe('button');
    expect(late.getAttribute('aria-expanded')).toBe('false');
    fireEvent.keyDown(late, { key: 'Enter' });
    expect(late.getAttribute('aria-expanded')).toBe('true');
  });
});

describe('ProductMetadata value formatting & [object Object] sanitization', () => {
  it('formats strings, arrays of option objects, and nested localized objects cleanly', () => {
    expect(formatMetadataValue('عود كمبودي')).toBe('عود كمبودي');
    expect(
      formatMetadataValue([
        { id: 1, name: 'عود' },
        { id: 2, name: 'عنبر' },
        { id: 3, name: 'مسك' },
      ])
    ).toBe('عود، عنبر، مسك');
    expect(formatMetadataValue({ label: 'شتاء' })).toBe('شتاء');
    expect(formatMetadataValue({ ar: 'مساء ومناسبات' })).toBe('مساء ومناسبات');
    expect(formatMetadataValue('[object Object]')).toBe('');
    expect(formatMetadataValue({})).toBe('');
  });

  it('extracts field name -> formatted value map from structured metadata payloads', () => {
    const map = extractMetadataMap({
      data: [
        {
          name: 'خصائص المنتج',
          fields: [
            { name: 'الرائحة', value: [{ name: 'عود' }, { name: 'عنبر' }] },
            { name: 'الموسم', value: { name: 'شتاء' } },
          ],
        },
      ],
    });
    expect(map.get('الرائحة')).toBe('عود، عنبر');
    expect(map.get('الموسم')).toBe('شتاء');
  });

  it('hides rows containing [object Object] and replaces them when Salla metadata API resolves real labels', async () => {
    const getMetadata = vi.fn().mockResolvedValue({
      data: [
        {
          fields: [
            { name: 'الرائحة', value: [{ name: 'عود' }, { name: 'عنبر' }] },
            { name: 'الموسم', value: { name: 'شتاء' } },
          ],
        },
      ],
    });
    (window as unknown as { salla?: unknown }).salla = { product: { getMetadata } };

    const { container } = render(<ProductMetadata productId={12345} />);
    const box = document.createElement('div');
    box.className = 's-metadata-box';
    box.innerHTML =
      '<div class="s-metadata-box-header">خصائص المنتج</div>' +
      '<div class="s-metadata-row"><p class="s-metadata-row-name">الرائحة</p><p class="s-metadata-row-value">[object Object],[object Object]</p></div>' +
      '<div class="s-metadata-row"><p class="s-metadata-row-name">الموسم</p><p class="s-metadata-row-value">[object Object]</p></div>' +
      '<div class="s-metadata-row"><p class="s-metadata-row-name">مجهول</p><p class="s-metadata-row-value">[object Object]</p></div>';
    container.querySelector('.product-metadata > div')!.appendChild(box);

    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();

    const rows = [...box.querySelectorAll<HTMLElement>('.s-metadata-row')];
    expect(rows[0].style.display).not.toBe('none');
    expect(rows[0].querySelector('.s-metadata-row-value')?.textContent).toBe('عود، عنبر');
    expect(rows[1].style.display).not.toBe('none');
    expect(rows[1].querySelector('.s-metadata-row-value')?.textContent).toBe('شتاء');
    expect(rows[2].style.display).toBe('none');

    delete (window as unknown as { salla?: unknown }).salla;
  });
});
