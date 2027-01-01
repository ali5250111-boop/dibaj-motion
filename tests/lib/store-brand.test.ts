import { describe, expect, it } from 'vitest';
import {
  applyStoreBranding,
  cleanBrandHead,
  DEFAULT_BRAND_DESCRIPTION,
  DEFAULT_BRAND_NAME,
  displayStoreDescription,
  displayStoreName,
} from '../../app/lib/store-brand';

describe('store branding', () => {
  const theme = { settings: { brand_name: 'الديباج للعبايات', brand_description: DEFAULT_BRAND_DESCRIPTION } };

  it.each(['', '   ', 'متجر تجريبي', 'Demo Store', 'DEMO STORE', 'متجر تجريبي - Demo Store', 'test', 'TEST'])(
    'replaces placeholder store name %j',
    (name) => {
      const data = {
        store: {
          name,
          description: '<p>متجر تجريبي - Demo Store</p>',
          meta: { title: name, description: 'متجر تجريبي - Demo Store' },
        },
        theme,
      };
      applyStoreBranding(data);
      expect(data.store.name).toBe(DEFAULT_BRAND_NAME);
      expect(data.store.description).toBe(DEFAULT_BRAND_DESCRIPTION);
      expect(data.store.meta.description).toBe(DEFAULT_BRAND_DESCRIPTION);
      if (name.trim()) expect(data.store.meta.title).toBe(DEFAULT_BRAND_NAME);
    }
  );

  it('uses the merchant-configured theme settings', () => {
    const custom = { settings: { brand_name: 'دار الأناقة', brand_description: 'عباءات مختارة للمناسبات' } };
    expect(displayStoreName({ name: 'test' }, custom)).toBe('دار الأناقة');
    expect(displayStoreDescription({ description: 'Demo Store' }, custom)).toBe('عباءات مختارة للمناسبات');
  });

  it.each(['دار ليلى للعبايات', 'Latest Fashion', 'Contest Couture', 'Acme'])(
    'keeps the real merchant identity %j',
    (name) => {
      const data = { store: { name, description: '<p>عبايات مصممة خصيصًا</p>' }, theme };
      applyStoreBranding(data);
      expect(data.store).toEqual({ name, description: '<p>عبايات مصممة خصيصًا</p>' });
    }
  );

  it('cleans metadata and structured data', () => {
    const data = { store: { name: 'متجر تجريبي' }, theme };
    applyStoreBranding(data);
    const head = cleanBrandHead(
      {
        meta: [
          { title: 'عباية | متجر تجريبي' },
          { property: 'og:site_name', content: 'Demo Store' },
          { name: 'description', content: 'متجر تجريبي - Demo Store' },
        ],
        scripts: [
          { type: 'application/ld+json', children: JSON.stringify({ seller: { name: 'متجر تجريبي' } }) },
          { type: 'text/javascript', children: 'window.ready = true;' },
        ],
      },
      data
    );
    expect(JSON.stringify(head)).not.toContain('متجر تجريبي');
    expect(JSON.stringify(head)).not.toContain('Demo Store');
    expect(head.meta[1].content).toBe(DEFAULT_BRAND_NAME);
    expect(JSON.parse(head.scripts[0].children).seller.name).toBe(DEFAULT_BRAND_NAME);
  });
});
