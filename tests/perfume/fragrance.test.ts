import { describe, expect, it } from 'vitest';
import { concentrationOf, parseFragrance, pricePerUnit, sizeOf } from '../../app/components/perfume/fragrance';

describe('fragrance helpers', () => {
  it('reads a notes pyramid written in Arabic in the product description', () => {
    const html = '<p>عطر شرقي فاخر.</p><p>المقدمة: برغموت، زعفران، هيل</p><p>القلب: ورد طائفي، عود كمبودي</p><p>القاعدة: عنبر، مسك، صندل</p><p>الثبات: ٥</p><p>الفوحان: متوسط</p><p>المناسبة: مساء، شتاء</p>';
    const profile = parseFragrance(html);
    expect(profile?.top).toEqual(['برغموت', 'زعفران', 'هيل']);
    expect(profile?.heart).toEqual(['ورد طائفي', 'عود كمبودي']);
    expect(profile?.base).toEqual(['عنبر', 'مسك', 'صندل']);
    expect(profile?.longevity).toBe(5);
    expect(profile?.sillage).toBe(3);
    expect(profile?.occasions).toEqual(['مساء', 'شتاء']);
  });

  it('reads English notes and never invents a profile', () => {
    expect(parseFragrance('Top notes: bergamot, pink pepper<br>Base: amber')?.top).toEqual(['bergamot', 'pink pepper']);
    expect(parseFragrance('<p>عطر جميل يدوم طويلًا</p>')).toBeNull();
    expect(parseFragrance(undefined)).toBeNull();
  });

  it('detects concentration and size from the product name', () => {
    expect(concentrationOf('عود ملكي أو دو بارفان 100 مل')?.code).toBe('EDP');
    expect(concentrationOf('Rose Eau de Parfum')?.code).toBe('EDP');
    expect(concentrationOf('دهن عود كمبودي')?.code).toBe('Oil');
    expect(concentrationOf('عطر بدون وصف')).toBeNull();
    expect(sizeOf('عنبر 75ml')).toEqual({ amount: 75, unit: 'مل' });
    expect(sizeOf('دهن عود ١٢ تولة')).toEqual({ amount: 12, unit: 'تولة' });
  });

  it('computes price per unit', () => {
    expect(pricePerUnit('420', { amount: 100, unit: 'مل' })).toBe('4.20 ر.س / مل');
    expect(pricePerUnit(890, { amount: 12, unit: 'مل' })).toBe('74 ر.س / مل');
    expect(pricePerUnit('', { amount: 12, unit: 'مل' })).toBe('');
  });
});
