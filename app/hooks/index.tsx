import { hookRegistry, HookName, type HookContext } from '@salla.sa/twilight-theme-engine/hooks';
import type { Product } from '@salla.sa/twilight-theme-engine/types';
import { displayStoreName } from '../lib/store-brand';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { AddProductToast } from '../components/cart';
import { DigitalFilesSettings } from '../components/product';
import { MadeWithSalla } from '@salla.sa/twilight-theme-engine/layout';
import { AnnouncementBar, FooterNewsletter, ThemeProductExtras } from '../components/common/ThemeExtras';
import { ProductTrustStrip } from '../components/perfume/PerfumeBlocks';

function CopyrightStoreName({ storeName }: { storeName?: string }) {
  const { store, theme } = useTwilight();
  return (
    <>
      {displayStoreName(storeName ? { name: storeName } : store, theme)}
      <MadeWithSalla className="ms-2" />
    </>
  );
}

export function registerThemeHooks() {
  hookRegistry.register('header:start', () => <AnnouncementBar />);
  hookRegistry.register('footer:start', () => <FooterNewsletter />);
  hookRegistry.register(HookName.PRODUCT_START, () => <ProductTrustStrip />);

  hookRegistry.register('copyright', (ctx: { storeName?: string }) => (
    <CopyrightStoreName storeName={ctx?.storeName} />
  ));

  // Register AddProductToast at body:end hook slot. Default on (twilight.json
  // ships the setting `"value": true`); only an explicit `false` turns it off.
  hookRegistry.register(
    HookName.BODY_END,
    (context: HookContext) => {
      const { twilight } = context;
      if (twilight?.theme?.settings?.enable_add_product_toast === false) return null;
      return <AddProductToast />;
    },
    50
  );

  // Register DigitalFilesSettings at product:single.description hook slot
  // Receives product from ProductDetails via context prop
  hookRegistry.register(HookName.PRODUCT_DESCRIPTION, (context: HookContext) => <ThemeProductExtras {...context} />);
  hookRegistry.register(
    HookName.PRODUCT_DESCRIPTION,
    (context: HookContext) => {
      const { product } = context as { product?: Product };
      if (!product?.digital_files_settings) return null;
      return <DigitalFilesSettings {...product.digital_files_settings} />;
    },
    50
  );
}
