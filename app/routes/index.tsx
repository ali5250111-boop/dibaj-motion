import { createFileRoute } from '@tanstack/react-router';
import { Home } from '@salla.sa/twilight-theme-engine/routes/home';
import type { HomeLoaderData } from '@salla.sa/twilight-theme-engine/routes/home';
import { HomeSkeleton } from '@salla.sa/twilight-theme-engine/skeleton';
import { withHead } from '@salla.sa/twilight-theme-engine/tanstack';
import { HookSlot } from '@salla.sa/twilight-theme-engine/hooks/HookSlot';
import { PerfumeShowcase } from '../components/perfume/PerfumeBlocks';
import { MotionScope } from '../lib/motion';

export const Route = createFileRoute('/{-$locale}/')({
  loader: ({ params }): Promise<HomeLoaderData> => Home.loader({ locale: params.locale }),
  head: withHead(Home),
  pendingComponent: () => <HomeSkeleton />,
  component: HomeComponent,
});

/**
 * The home page is the merchant's own block layout from the theme editor.
 *
 * - The store placed blocks: render them only. Every niche section is a
 *   theme-editor block (`twilight.json`), so the merchant edits, reorders or
 *   removes it there; nothing is hard-coded above the layout any more.
 * - The store placed no blocks yet (a fresh install or the theme preview):
 *   render the theme's niche showcase instead of the engine's endless
 *   "latest products" fallback, so the preview shows content that matches the
 *   theme's niche rather than whatever products the preview store carries.
 */
function HomeComponent() {
  const data = Route.useLoaderData();
  const components = data?.components ?? [];
  if (!components.length) {
    return (
      <>
        <HookSlot name="home:start" />
        <MotionScope>
          <PerfumeShowcase />
        </MotionScope>
        <HookSlot name="home:end" />
      </>
    );
  }
  return (
    <MotionScope>
      <Home.Component {...data} />
    </MotionScope>
  );
}

