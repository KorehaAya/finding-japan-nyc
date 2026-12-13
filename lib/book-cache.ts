import { newestFirst, readStamp, type Stamp } from "./stamps";
import { clearFindIntents } from "./find-intent";

const key = "fj:private-book:v1";

// Single-owner device cache. No private data is returned by the service worker.
export function cachedPages(owner: string): Stamp[] {
  try {
    const book = JSON.parse(localStorage.getItem(key) ?? "null");
    if (book?.owner === owner) return book.pages.map((row: unknown) => readStamp(row, owner));
  } catch { /* Missing, unavailable or obsolete device data. */ }
  return [];
}

export function storePages(owner: string, pages: Stamp[]) {
  try {
    localStorage.setItem(key, JSON.stringify({ owner, pages }));
    return true;
  } catch { return false; }
}

export function storeStamp(owner: string, stamp: Stamp) {
  const otherPages = cachedPages(owner).filter(page => page.id !== stamp.id);
  return storePages(owner, newestFirst([...otherPages, stamp]));
}

export function clearPrivateData() {
  clearFindIntents();
  try { localStorage.removeItem(key); } catch { /* Device storage disabled. */ }
}

export function switchBookOwner(owner: string) {
  try {
    const book = JSON.parse(localStorage.getItem(key) ?? "null");
    if (book && book.owner !== owner) clearPrivateData();
  } catch { clearPrivateData(); }
}

// An expired session cannot refresh without a connection. Match the persisted
// Supabase user only for local reading, never as authority for a server request.
export function offlineOwner(): string | undefined {
  if (navigator.onLine) return;
  try {
    const url = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "");
    const sessionKey = `sb-${url.hostname.split(".")[0]}-auth-token`;
    const session = JSON.parse(localStorage.getItem(sessionKey) ?? "null");
    if (typeof session?.user?.id === "string") return session.user.id;
  } catch { /* No matching session. */ }
}
