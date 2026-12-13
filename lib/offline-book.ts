import grain from "../app/grain.png";
import { motifSet } from "./stamp-motifs";

let preparing: Promise<void> | undefined;

// Prepare the anonymous, statically rendered book before the first offline open.
// Commit the HTML last, only after this build's scripts, styles and local art exist.
async function prepare() {
  await navigator.serviceWorker.register("/book-sw.js", { scope: "/book" });
  const cache = await caches.open("fj-book-shell-v1");
  const response = await fetch("/book", { cache: "no-cache" });
  if (!response.ok || response.redirected) throw new Error("Book shell unavailable");
  const html = new DOMParser().parseFromString(await response.clone().text(), "text/html");
  const urls = new Set([grain.src, ...Object.values(motifSet).map(motif => motif.src)]);
  for (const element of html.querySelectorAll("script[src],link[rel=stylesheet],link[as=font],link[as=script]")) {
    const path = element.getAttribute("src") ?? element.getAttribute("href");
    if (path?.startsWith("/_next/static/")) urls.add(path);
  }
  // Noto Serif JP has over a hundred subsets. Prime only the book's Latin
  // and seal glyphs, even if this device has never rendered a page yet.
  await Promise.allSettled([
    document.fonts.load('700 20px "Noto Serif JP"', "Goshuin book 来店"),
    ...[400, 500, 600, 700].map(weight => document.fonts.load(weight + " 14px Inter")),
  ]);
  for (const entry of performance.getEntriesByType("resource")) {
    const url = new URL(entry.name);
    if (url.origin === location.origin && url.pathname.startsWith("/_next/static/") &&
        url.pathname.endsWith(".woff2")) urls.add(url.href);
  }
  await Promise.all([...urls].map(async url => {
    if (!await cache.match(url)) await cache.add(url);
  }));
  await cache.put("/book", response);
}

export function prepareOfflineBook() {
  if (!navigator.onLine || !("serviceWorker" in navigator) || !("caches" in window)) return;
  preparing ??= prepare().catch(() => { preparing = undefined; });
  return preparing;
}
