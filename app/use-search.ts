import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Camera, Point, Viewport } from "../lib/map";
import { bestRemoval, meaningful, withoutTag, type Hit, type Query } from "../lib/search";
import { parseSearch, searchShops } from "../lib/search-api";
import { useQuery } from "./use-places";

const pageSize = 3;
const empty: Hit[] = [];

function frame(rows: Hit[], width: number, height: number): Camera | null {
  if (!rows.length || !width || !height) return null;
  const lat = rows.map(row => row.lat), lng = rows.map(row => row.lng);
  const sideSheet = width >= 940 && height > 600;
  return {
    bounds: [
      { lat: Math.min(...lat) - .00005, lng: Math.min(...lng) - .00005 },
      { lat: Math.max(...lat) + .00005, lng: Math.max(...lng) + .00005 },
    ],
    maxZoom: 15.7,
    padding: {
      top: Math.min(246, height * .60), bottom: Math.min(108, height * .28),
      left: sideSheet ? 488 : 48, right: 48,
    },
  };
}

export function useSearch(position?: Point, view?: Viewport) {
  const [panel, show] = useState<"closed" | "typing" | "parsing" | "results" | "detail" | "card">("closed");
  const [text, setText] = useState("");
  const [query, setQuery] = useState<Query>();
  const [error, setError] = useState("");
  const [page, setPage] = useState(0);
  const [chosen, choose] = useState<Hit>();
  const parse = useRef<AbortController | null>(null);
  useEffect(() => () => parse.current?.abort(), []);

  const matches = useQuery(useCallback((signal: AbortSignal) =>
    query ? searchShops(query, position, signal) : Promise.resolve(empty), [query, position]));
  const rows = Array.isArray(matches.value) ? matches.value : empty;
  const none = !!query && matches.value?.length === 0;
  const suggestion = useQuery(useCallback(async (signal: AbortSignal) => {
    if (!none || !query) return;
    return bestRemoval(query, async variant => (await searchShops(variant, position, signal)).length);
  }, [none, query, position]));

  // Nearby places provide subdued context on the map only, never item evidence.
  const browsing = !!query && query.mode === "item";
  const context = useQuery(useCallback((signal: AbortSignal) => browsing
    ? searchShops({ mode: "category", tags: [], category: null, item_name: null, fallback: false }, position, signal)
    : Promise.resolve(empty), [browsing, position]));

  const start = Math.min(page, Math.max(0, Math.ceil(rows.length / pageSize) - 1)) * pageSize;
  const visible = useMemo(() => rows.slice(start, start + pageSize), [rows, start]);
  const width = view?.width ?? 0, height = view?.height ?? 0;
  const camera = useMemo(() => frame(visible, width, height), [visible, width, height]);
  const backdrop = context.value;
  const muted = useMemo(() => Array.isArray(backdrop)
    ? backdrop.filter(place => !rows.some(hit => place.id === hit.id)) : empty, [backdrop, rows]);
  const candidates = useMemo(() => [...visible, ...muted], [visible, muted]);

  function edit(value: string) {
    parse.current?.abort();
    setError("");
    setQuery(undefined);
    setText(value);
    show("typing");
  }

  function update(next: Query) {
    choose(undefined);
    setPage(0);
    setQuery(next);
    show("results");
  }

  async function submit(value: string) {
    const clean = value.trim();
    edit(clean);
    if (!meaningful(clean)) return setError("Try a product or shop name.");
    const request = new AbortController();
    parse.current = request;
    show("parsing");
    const filters = await parseSearch(clean, request.signal);
    if (request.signal.aborted) return;
    if (filters) update(filters);
    else {
      setError("Try a product or shop name.");
      show("typing");
    }
  }

  function close() {
    if (panel === "detail" || panel === "card") return show("results");
    edit("");
    choose(undefined);
    show("closed");
  }

  return {
    panel, show, query, text, edit, submit, error, close, chosen, choose,
    open: panel !== "closed", camera, candidates, visible, muted, start, total: rows.length,
    loading: panel === "parsing" || (!!query && matches.value === undefined),
    failed: matches.value === "error", retry: matches.retry,
    suggestion: suggestion.value === "error" ? undefined : suggestion.value,
    turn: (offset: number) => setPage(start / pageSize + offset),
    remove: (tag: string) => query && update(withoutTag(query, tag)),
    add: (tag: string) => {
      if (!query || !tag || query.tags.some(t => t.toLowerCase() === tag.toLowerCase())) return;
      update({ ...query, mode: "item", tags: [...query.tags, tag], item_name: query.item_name || tag });
    },
    browse: () => query && update({ ...query, category: query.mode === "category" ? null : query.category,
      mode: "category", item_name: null, tags: [] }),
  };
}

export type SearchState = ReturnType<typeof useSearch>;
