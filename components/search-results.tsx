import { IconArrowRight, IconChevronLeft, IconChevronRight, IconMapPinFilled, IconSparkles } from "@tabler/icons-react";
import type { SearchState } from "../app/use-search";
import type { MapMarker, Point, Viewport } from "../lib/map";
import { freshness, sourceNames, type Hit, type Sighting } from "../lib/search";
import { distanceText, webUrl } from "../lib/visit";
import { shopIcons } from "./icons";
import { shopLabels } from "./places";

function old(hit: Hit) {
  return (hit.sighting?.age_days ?? 0) > 90;
}

export function searchMarkers(search: SearchState, view: Viewport, open: (hit: Hit) => void): MapMarker[] {
  const markers: MapMarker[] = [];
  const occupied = search.visible.map(hit => view.visible.get(hit.id)).filter(p => p !== undefined);
  for (const shop of search.muted) {
    const point = view.visible.get(shop.id);
    if (!point || occupied.some(p => Math.hypot(point.x - p.x, point.y - p.y) < 58)) continue;
    occupied.push(point);
    markers.push({ ...shop, content: <IconMapPinFilled className="muted-place" aria-hidden="true" /> });
    if (markers.length === 6) break;
  }

  // Keep each number tappable even for neighbours in the same building.
  const groups: { anchor: Hit; hits: Hit[] }[] = [];
  for (const hit of search.visible) {
    const point = view.visible.get(hit.id);
    const near = groups.find(({ anchor }) => {
      const p = view.visible.get(anchor.id);
      return p && point && Math.abs(p.x - point.x) < 44 && Math.abs(p.y - point.y) < 48;
    });
    if (near) near.hits.push(hit);
    else groups.push({ anchor: hit, hits: [hit] });
  }
  for (const { anchor, hits } of groups) {
    markers.push({ ...anchor, content: <div className="match-pins">
      {hits.map(hit => {
        const n = search.start + search.visible.indexOf(hit) + 1;
        return <button key={hit.id} onClick={() => open(hit)} data-old={old(hit)}
          aria-label={`Map pin ${n}, ${hit.name}`}>
          <IconMapPinFilled /><b>{n}</b>
        </button>;
      })}
    </div> });
  }
  return markers;
}

function Evidence({ lead }: { lead: Sighting }) {
  const { seen, label } = freshness(lead.age_days);
  return <>
    <span className="lead-source">
      <b data-source={lead.source_level}>{sourceNames[lead.source_level]}</b>
      <time dateTime={lead.seen_at}>{seen}</time>
      {lead.is_sample && <b>Sample data</b>}
    </span>
    <span className="lead-age" data-age={label} data-warning={lead.item_status !== "seen" || lead.unverified}>
      {label}
      {lead.item_status === "out_of_stock" && " · Out of stock"}
      {lead.item_status === "reported_missing" && " · Reported missing"}
      {(lead.unverified || lead.source_level === "social") && " · Unverified"}
    </span>
  </>;
}

export function ItemStatus({ hit, item }: { hit: Hit; item: string }) {
  const source = webUrl(hit.sighting?.source_url);
  return <section className="item-status">
    <h3>{hit.sighting?.item_name || item}</h3>
    {hit.sighting ? <Evidence lead={hit.sighting} /> : <p>No recent sighting · Stock hasn’t been confirmed.</p>}
    {source && <a href={source} target="_blank" rel="noreferrer">View source <IconArrowRight /></a>}
  </section>;
}

export type ResultProps = { search: SearchState; position?: Point; open: (hit: Hit) => void };

function ShopRow({ hit, n, position, open }: Omit<ResultProps, "search"> & { hit: Hit; n: number }) {
  const Glyph = shopIcons[hit.category];
  return <button className="hit" onClick={() => open(hit)} data-old={old(hit)}>
    <b>{n}</b>
    <span>
      <strong>{hit.name}<small>{distanceText(hit, position)}</small></strong>
      {hit.sighting ? <Evidence lead={hit.sighting} /> :
        <span className="hit-category"><Glyph size={17} />{shopLabels[hit.category]}{hit.reason && " · " + hit.reason}</span>}
    </span>
    <IconChevronRight />
  </button>;
}

export function Matches({ search, position, open }: ResultProps) {
  const { visible, start, total, query } = search;
  const likely = visible.findIndex(hit => hit.kind === "likely");
  const end = start + visible.length;
  return <>
    {total > visible.length && <nav className="search-pages" aria-label="More results">
      <button disabled={!start} aria-label="Previous places" onClick={() => search.turn(-1)}><IconChevronLeft /></button>
      <span aria-live="polite">{start + 1}–{end} of {total} places</span>
      <button disabled={end >= total} aria-label="Next places" onClick={() => search.turn(1)}><IconChevronRight /></button>
    </nav>}
    {likely !== 0 && <div className="sheet-heading">
      <h1>{total} {total === 1 ? "place" : "places"} to try</h1>
      <span className="match-mode">{query?.fallback ? "Keywords" : query?.mode === "item" && <><IconSparkles />AI tags</>}</span>
    </div>}
    {visible.map((hit, i) => <div key={hit.id}>
      {i === likely && <div className="likely">
        <h1>No recent sighting · Places likely to carry it</h1>
        <p>These places match your search. Stock hasn’t been confirmed.</p>
      </div>}
      <ShopRow hit={hit} n={start + i + 1} position={position} open={open} />
    </div>)}
    {likely >= 0 && <button className="card-link" onClick={() => search.show("card")}>
      Send a find card<IconArrowRight />
    </button>}
  </>;
}
