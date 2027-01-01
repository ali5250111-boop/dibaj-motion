import { useEffect, useRef, useState } from 'react';
import { useRouterState } from '@tanstack/react-router';
import { SallaSocial } from '@salla.sa/twilight-components-react/social';
import { SallaUserMenu } from '@salla.sa/twilight-components-react/user-menu';
import { SallaCartSummary } from '@salla.sa/twilight-components-react/cart-summary';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { settingValue } from '../../lib/store-bind';
import { displayStoreName, displayStoreDescriptionHtml } from '../../lib/store-brand';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { HookSlot } from '@salla.sa/twilight-theme-engine/hooks';
import { Image } from '@salla.sa/twilight-theme-engine/common';
import { MapPinIcon, SearchIcon, ShoppingBagIcon } from '../icons';
import { useAppSafeAreaTop } from '../../hooks/useAppSafeAreaTop';
import { useNavHasContent } from '../../hooks/useNavHasContent';
import { HOME_ROUTE_ID, PRODUCT_ROUTE_ID } from '../../lib/routeIds';
import { HeaderMainMenu } from './HeaderMainMenu';
import { HeaderNav } from './HeaderNav';
import { HeaderTopnav } from './HeaderTopnav';
import { PageAdvertisements } from './PageAdvertisements';

/** Opens the Salla search modal (the `<SallaSearch />` mounted in `app/routes/__root.tsx`). */
const openSearch = () => window.salla?.event?.dispatch('search::open');

const openScopes = () => window.salla?.event?.dispatch('scopes::open');

// What the component will render: <salla-social> skips WhatsApp.
const hasSocialLinks = (social?: object) =>
  Object.entries(social ?? {}).some(([key, value]) => Boolean(value) && key !== 'whatsapp');

/** Search trigger — opens the Salla search modal via the `search::open` event. */
function SearchButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      className="header-action site-header__search"
      aria-label={label}
      onClick={openSearch}
    >
      <SearchIcon aria-hidden="true" />
    </button>
  );
}

/** Branch / scope trigger — opens `<SallaScopes>` (mounted in `ThemeLayout`) via the
 * `scopes::open` event. Icon-only; the current scope name is the accessible label. */
function ScopeButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      data-testid="store-header-scope-btn"
      className="header-action site-header__scope"
      aria-label={label}
      aria-haspopup="dialog"
      title={label}
      onClick={openScopes}
    >
      <MapPinIcon aria-hidden="true" />
    </button>
  );
}

/** Store name, description and social links, under the main bar. The store's
 *  phone and email are in the footer, under its description. */
function HeaderIntro({ isHomePage }: { isHomePage: boolean }) {
  const { store, theme } = useTwilight();
  // The page's `<h1>` on home. `isHomePage` is the route match, which the server
  // and the client agree on (unlike `useIsHome()`, e.g. on a 404), so the `<h1>`
  // is in the SSR HTML without a hydration mismatch.
  const Title = isHomePage ? 'h1' : 'p';
  const hasSocial = hasSocialLinks(store?.social);

  return (
    <div className="site-header__intro">
      <div className="container site-header__intro-inner">
        <Title className="site-header__intro-title">{displayStoreName(store, theme)}</Title>
        {store?.description && (
          <div
            className="site-header__intro-text"
            // Merchant-authored HTML, mirrors the Twig theme's `store.description|raw`.
            dangerouslySetInnerHTML={{ __html: displayStoreDescriptionHtml(store, theme) }}
          />
        )}
        {/* The slot reserves the loaded row's space in the SSR HTML (header.scss). */}
        <div className={`site-header__social-slot${hasSocial ? ' has-links' : ''}`}>
          <SallaSocial className="site-header__social" />
        </div>
      </div>
    </div>
  );
}

/**
 * Rebuilt storefront header — swapped in via `<TwilightProvider layout={ThemeLayout}>`.
 *
 * Two layouts, chosen by the `header_layout` theme setting:
 *  - **lite** (default): centered logo, a menu button that opens the slide-in
 *    drawer, action icons, then a store-name / description / social row.
 *  - **default**: a `lg+` top bar ({@link HeaderTopnav}) with the footer menu +
 *    language / branch / currency switchers, then a row of logo · horizontal
 *    mega-menu (`HeaderMainMenu`) · action icons. Below `lg` it collapses to the
 *    same mobile bar as lite (burger + drawer + icons).
 *
 * The menu opens a slide-in drawer at every breakpoint ({@link HeaderNav}); the
 * search icon opens the Salla search modal through the `search::open` event
 * (the `<SallaSearch />` instance mounted in the root layout, `app/routes/__root.tsx`). Styling
 * lives in `styles/04-components/header.scss`. The `header:start` / `header:end`
 * hook slots are kept for installed apps.
 *
 * The drawer's open state can be lifted: pass `navOpen` + `onNavOpenChange` and
 * the header renders controlled (ThemeLayout does this so the mobile bottom bar
 * shares the same drawer). Left unset, the header owns the state itself.
 */
interface HeaderProps {
  navOpen?: boolean;
  onNavOpenChange?: (open: boolean) => void;
}

export function Header({ navOpen: navOpenProp, onNavOpenChange }: HeaderProps = {}) {
  const { store, theme } = useTwilight();
  const { t } = useTranslation();
  const bag = (theme?.settings ?? {}) as Record<string, unknown>;
  // وقار: three header designs (atelier · boutique · minimal) and three tones (ivory · sand · oud).
  const wqLayout = settingValue(bag.dibaj_header_layout, 'atelier');
  const wqTone = settingValue(bag.dibaj_header_tone, 'ivory');
  const wqCta = bag.dibaj_header_cta !== false && bag.dibaj_header_cta !== 'false';
  const wqCtaText = settingValue(bag.dibaj_header_cta_text, 'اكتشفي التشكيلة');
  // Saved settings may still hold the old «مكتشف العطر» anchor; send it to the families section.
  const wqCtaUrl = settingValue(bag.dibaj_header_cta_url, '/#dibaj-categories').replace(/#dibaj-categories\b/g, '#dibaj-categories');
  const isDefaultLayout = theme?.settings?.header_layout === 'default' || wqLayout !== 'minimal';
  const stickyEnabled = theme?.settings?.header_is_sticky !== false;
  const navHasContent = useNavHasContent();
  const [navOpenState, setNavOpenState] = useState(false);
  const navOpen = navOpenProp ?? navOpenState;
  const setNavOpen = (open: boolean) => {
    if (navOpenProp === undefined) setNavOpenState(open);
    onNavOpenChange?.(open);
  };
  const [scrolled, setScrolled] = useState(false);
  // Route match, not the `body` route class (`ROUTE_CLASS_MAP`, set from a
  // client effect) — during a pending client-side navigation *into* the
  // product page the body class can still read the *previous* route for a
  // moment (e.g. `.index`), leaving the mobile header visible until the
  // navigation settles. This is correct from the first tick of the
  // transition, matching `MobilePageTitleBar`'s product-page check.
  const isProductPage = useRouterState({
    select: (state) => state.matches.some((match) => match.routeId === PRODUCT_ROUTE_ID),
  });
  // Same for home: `body.index` only exists after hydration, so the SSR home
  // page painted with the mobile header collapsed and then grew (CLS 0.38).
  const isHomePage = useRouterState({
    select: (state) => state.matches.some((match) => match.routeId === HOME_ROUTE_ID),
  });
  // Store name, description, social and contacts under the logo: lite layout only,
  // when `header_show_store_info` is explicitly on (missing counts as off), and
  // on the home page alone unless `header_store_info_home_only` is turned off.
  const introSettings = theme?.settings as
    | { header_show_store_info?: boolean; header_store_info_home_only?: boolean }
    | undefined;
  const showIntro =
    !isDefaultLayout &&
    introSettings?.header_show_store_info === true &&
    (introSettings?.header_store_info_home_only === false || isHomePage);
  const BrandName = isHomePage && !showIntro ? 'h1' : 'span';
  // Marker in the flow, right where the main bar sits. The bar pins once this
  // scrolls out the top of the viewport (see below).
  const stickySentinelRef = useRef<HTMLDivElement>(null);
  // Inside the Salla app the pinned bar sits below the status bar, so it must
  // pin when the sentinel reaches that line, not the screen's top edge.
  const safeTop = useAppSafeAreaTop();

  // Pin the main bar on scroll.
  //  - lite: near-immediately, once the page moves off the top;
  //  - default: only once the whole stack above the bar (ad + top bar) has
  //    scrolled away and the bar itself reaches the viewport edge. An
  //    IntersectionObserver on a zero-height sentinel does this without the
  //    boundary flicker a scrollY threshold would have (the sentinel keeps its
  //    place when the bar goes `position: fixed`, since `__bar-outer` reserves
  //    the height).
  useEffect(() => {
    if (!stickyEnabled) {
      setScrolled(false);
      return;
    }

    if (!isDefaultLayout) {
      const onScroll = () => setScrolled(window.scrollY > 4);
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
      return () => window.removeEventListener('scroll', onScroll);
    }

    const sentinel = stickySentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(([entry]) => setScrolled(!entry.isIntersecting), {
      threshold: 0,
      rootMargin: `-${safeTop}px 0px 0px 0px`,
    });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [isDefaultLayout, stickyEnabled, safeTop]);

  const searchLabel = t('blocks.header.search', 'Search');

  return (
    <header
      className={`site-header site-header--${isDefaultLayout ? 'default' : 'lite'} site-header--wq-${wqLayout} site-header--tone-${wqTone}${
        isProductPage ? ' site-header--product' : ''
      }${isHomePage ? ' site-header--home' : ''}`}
      suppressHydrationWarning
    >
      {/* The status bar's height inside the Salla app; nothing in a browser (header.scss). */}
      <div className="site-header__safe-area" aria-hidden="true" />
      <HookSlot name="header:start" />

      <div className="site-header__ad">
        <PageAdvertisements />
      </div>

      {/* "Delivering to …" tag (bullet delivery). Phones get it above the bars; on
          desktop it sits in the top nav (default layout) or its own slim row (lite).
          The element renders nothing when the store / market has no bullet delivery. */}
      <div className="site-header__bullet lg:hidden">
        <salla-bullet-delivery-tag data-testid="store-header-bullet-delivery-mobile" />
      </div>
      {isDefaultLayout ? (
        <HeaderTopnav />
      ) : (
        <div className="site-header__bullet site-header__bullet--desktop hidden lg:block">
          <div className="container">
            <salla-bullet-delivery-tag data-testid="store-header-bullet-delivery-desktop" />
          </div>
        </div>
      )}

      {isDefaultLayout && (
        <div ref={stickySentinelRef} className="site-header__sticky-sentinel" aria-hidden="true" />
      )}

      <div className="site-header__bar-outer">
        <div className={`site-header__bar${scrolled ? ' is-scrolled' : ''}`}>
          <div className="container site-header__bar-inner">
            {/* The cell stays when the button goes, so the logo keeps its place. */}
            <div className="site-header__nav-toggle">
              {navHasContent && (
                <button
                  type="button"
                  className="header-action"
                  aria-label={t('blocks.header.main_menu', 'Menu')}
                  aria-expanded={navOpen}
                  onClick={() => setNavOpen(true)}
                >
                  {/* CSS burger — staggered bars that even out on hover/focus
                      (styles: header.scss `.site-header__burger`). */}
                  <span className="site-header__burger" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </span>
                </button>
              )}
            </div>

            <a className="site-header__brand" href={store?.url || '/'}>
              <Image
                src={store?.logo}
                alt=""
                priority
                width={140}
                height={48}
              />
              {/* With no intro row, the home page's only `<h1>` is the store name here,
                  as in the engine Header. */}
              <BrandName className="sr-only">{displayStoreName(store, theme)}</BrandName>
            </a>

            {isDefaultLayout && (
              <nav
                className="site-header__mainmenu"
                aria-label={t('blocks.header.main_menu', 'Menu')}
              >
                <HeaderMainMenu />
              </nav>
            )}

            {settingValue(bag.header_search_mode, 'icon') === 'bar' || wqLayout === 'boutique' ? (
              <button type="button" className="site-header__searchbar" onClick={openSearch} aria-label={searchLabel}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3-3"/></svg>
                {searchLabel}
              </button>
            ) : null}
            <div className="site-header__actions">
              {wqCta && wqCtaText && wqLayout !== 'minimal' ? (
                <a className="site-header__cta" href={wqCtaUrl}>
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                    <path d="M9 3h6M10 3v3.2a5 5 0 0 0-3 4.6V19a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-8.2a5 5 0 0 0-3-4.6V3" />
                  </svg>
                  <span>{wqCtaText}</span>
                </a>
              ) : null}
              <SallaUserMenu avatarOnly showHeader relativeDropdown className="header-action" />
              {store?.scope && (
                <ScopeButton label={store.scope.name || t('blocks.header.branches', 'Branches')} />
              )}
              <SallaCartSummary className="header-action">
                <ShoppingBagIcon slot="icon" aria-hidden="true" />
              </SallaCartSummary>
              <SearchButton label={searchLabel} />
            </div>
          </div>
        </div>
      </div>

      {showIntro && <HeaderIntro isHomePage={isHomePage} />}

      <HeaderNav open={navOpen} onClose={() => setNavOpen(false)} />

      <HookSlot name="header:end" />
    </header>
  );
}
