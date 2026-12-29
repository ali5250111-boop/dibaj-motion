# وقار للعطور والعود · Waqar Perfume & Oud

Salla React theme ported from the Twig theme `salla-theme-waqar`.

Developer: Ali Al-Qarni (علي القرني) · 2026
Support email: ali5250111@gmail.com

The folder is a standalone theme root: the official Raed React starter
(`@salla.sa/theme-raed`, TanStack Start, `@salla.sa/twilight-theme-engine`)
plus this theme's `twilight.json`, perfume & oud styles, home sections, and help guide.

## Run

Node.js 22.22+ and pnpm 10.

```bash
pnpm install
pnpm dev
pnpm check:manifest
pnpm build
```

Arabic home: `/ar`. English: `/en`. Merchant guide: `/ar/help`.

Perfume sections live in `app/components/perfume/` (hero, fragrance families, scent finder,
perfume collection, oud origin story, gift-set builder, discovery samples, store promises)
and are registered as `home.waqar-*` blocks. The product page shows a fragrance profile
(notes pyramid, longevity, sillage, occasions, concentration, size, price per ml) read from
lines in the product description such as `المقدمة:` / `القلب:` / `القاعدة:`.
