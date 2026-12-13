type FindIntent = { shop_id: string; item_name: string; at: number };

const key = "fj:find-intents";
const lifetime = 24 * 60 * 60 * 1000;

// Keep the last Find action for each shop. Browsing never creates an intent.
function active(now: number): FindIntent[] {
  const raw = localStorage.getItem(key);
  if (!raw) return [];
  let intents: FindIntent[];
  try { intents = JSON.parse(raw); } catch { intents = []; }
  if (!Array.isArray(intents)) return [];
  const fresh = intents.filter(item =>
    typeof item?.shop_id === "string" && typeof item.item_name === "string" &&
    Number.isFinite(item.at) && item.at <= now && now - item.at < lifetime);
  if (fresh.length !== intents.length) localStorage.setItem(key, JSON.stringify(fresh));
  return fresh;
}

export function rememberFindIntent(shop_id: string, item: string, at = Date.now()) {
  const item_name = item.trim().slice(0, 200);
  if (!shop_id || !item_name) return;
  try {
    const others = active(at).filter(item => item.shop_id !== shop_id);
    localStorage.setItem(key, JSON.stringify([...others, { shop_id, item_name, at }]));
  } catch { /* Go and Save also work with device storage disabled. */ }
}

export function findIntent(shopId: string, now = Date.now()) {
  try {
    return active(now).find(item => item.shop_id === shopId);
  } catch { return undefined; }
}

export function clearFindIntents() {
  try { localStorage.removeItem(key); } catch { /* No device storage. */ }
}
