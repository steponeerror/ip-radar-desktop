import { extensionApi } from "./web-extension";

/** A right-click lookup handed from the background to whichever page opens. */
export interface PendingLookup {
  /** Extracted IP list, one per line; empty when the selection had none. */
  text: string;
  /** The background already started this batch. */
  started: boolean;
  /** Why the lookup could not start automatically. */
  notice?: string;
  at: number;
}
// Outside the radar.* prefix: page state updates ignore this key.
export const PENDING_LOOKUP = "ipRadar.pendingLookup";
export const LOOKUP_MENU_ID = "ip-radar-lookup";
const MAX_AGE_MS = 10 * 60_000;

/** Ignore malformed or stale hand-offs, e.g. from a popup that never opened. */
export function freshPending(
  value: unknown,
  now = Date.now(),
): PendingLookup | undefined {
  const item = value as Partial<PendingLookup> | undefined;
  if (
    !item ||
    typeof item.text !== "string" ||
    typeof item.at !== "number" ||
    now - item.at > MAX_AGE_MS ||
    item.at > now + 60_000
  )
    return;
  return {
    text: item.text,
    started: item.started === true,
    ...(typeof item.notice === "string" ? { notice: item.notice } : {}),
    at: item.at,
  };
}

/** Read and clear a waiting hand-off, then deliver later ones as they arrive. */
export function watchPendingLookup(callback: (item: PendingLookup) => void) {
  const api = extensionApi();
  const storage = api?.storage?.local;
  if (!storage) return () => {};
  const take = (value: unknown) => {
    const item = freshPending(value);
    if (value !== undefined) void storage.remove(PENDING_LOOKUP);
    if (item) callback(item);
  };
  const listener = (
    changes: Record<string, chrome.storage.StorageChange>,
    area: string,
  ) => {
    if (area === "local" && changes[PENDING_LOOKUP]?.newValue !== undefined)
      take(changes[PENDING_LOOKUP].newValue);
  };
  api.storage.onChanged.addListener(listener);
  void storage
    .get(PENDING_LOOKUP)
    .then((items) => take(items[PENDING_LOOKUP]))
    .catch(() => {});
  return () => api.storage.onChanged.removeListener(listener);
}
