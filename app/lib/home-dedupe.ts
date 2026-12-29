/**
 * Home-page product de-duplication between «الأكثر حضورًا هذا الموسم» (collection)
 * and «اختر عائلتك العطرية» (family filter).
 *
 * Both sections fall back to the store's latest products, so on a store with few
 * products they showed the same cards (Salla review 2026-12-27). The collection
 * publishes the product ids it renders; the family filter leaves those ids out.
 */
import { useEffect, useSyncExternalStore } from 'react';

type Claim = { ids: number[]; settled: boolean };

let claims = new Map<string, Claim>();
const listeners = new Set<() => void>();
let snapshot: { ids: ReadonlySet<number>; pending: boolean } = { ids: new Set(), pending: false };

function recompute() {
  const ids = new Set<number>();
  let pending = false;
  for (const claim of claims.values()) {
    if (!claim.settled) pending = true;
    claim.ids.forEach((id) => ids.add(id));
  }
  snapshot = { ids, pending };
  listeners.forEach((fn) => fn());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

const EMPTY = { ids: new Set<number>() as ReadonlySet<number>, pending: false };

/** Collection side: publish the ids shown by this collection instance. */
export function usePublishShownProducts(key: string, ids: number[], settled: boolean) {
  const sig = ids.join(',');
  useEffect(() => {
    claims.set(key, { ids: sig ? sig.split(',').map(Number) : [], settled });
    recompute();
  }, [key, sig, settled]);
  useEffect(
    () => () => {
      claims.delete(key);
      recompute();
    },
    [key],
  );
}

/** Family-filter side: ids already shown by a collection on this page. */
export function useShownProducts() {
  return useSyncExternalStore(
    subscribe,
    () => snapshot,
    () => EMPTY,
  );
}

/** Test helper. */
export function resetShownProducts() {
  claims = new Map();
  recompute();
}
