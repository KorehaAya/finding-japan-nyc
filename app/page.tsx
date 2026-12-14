"use client";

import Image from "next/image";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { IconArrowLeft, IconArrowRight, IconLocationFilled, IconMapPinFilled, IconX } from "@tabler/icons-react";
import { useAccount } from "../components/account";
import { EventDetails } from "../components/event-details";
import { EventGroupSheet, eventMarker } from "../components/event-pins";
import { ExploreSheet, ViewSwitch } from "../components/explore-sheet";
import { NearbyReminder } from "../components/nearby-reminder";
import { SearchBar, SearchSheet } from "../components/search";
import { ItemStatus, searchMarkers } from "../components/search-results";
import { BookIcon } from "../components/icons";
import { FirstUse } from "../components/welcome";
import { PlaceList, selectedShop, shopMarkers } from "../components/places";
import { ShopDetails } from "../components/shop-details";
import { VisitSheet } from "../components/visit-sheet";
import garden from "../docs/design/assets/empty.png";
import type { Category, Place, ShopPin } from "../lib/discovery";
import { MapAttribution, MapView, type Viewport } from "../lib/map";
import type { Hit } from "../lib/search";
import { distanceMeters, visitDate } from "../lib/visit";
import { useBook } from "./use-book";
import { useSearch } from "./use-search";
import { useEventPins, usePinArea } from "./use-event-pins";
import { city, useLocation, useVisitCamera } from "./use-location";
import { usePlaces } from "./use-places";
import "./home.css";
import "./visits.css";
import "./event-pins.css";
import "./search.css";

const empty: Place[] = [];

function visit(kind: "event" | "shop" | "nearby", id: string) {
  window.history.pushState({ mapVisit: true }, "", "/?" + new URLSearchParams({ [kind]: id }));
}

function back() {
  if (window.history.state?.mapVisit) window.history.back();
  else window.history.replaceState(null, "", "/");
}

function pick(place: Place) {
  visit("next" in place ? "event" : "shop", place.id);
}

function Home({ prime }: { prime: boolean }) {
  const params = useSearchParams();
  const eventId = params.get("event");
  const shopId = !eventId ? params.get("shop") : null;
  const nearbyId = !eventId && !shopId ? params.get("nearby") : null;
  const details = !!(shopId || eventId);
  const location = useLocation(prime);
  const account = useAccount();
  const [category, setCategory] = useState<Category | "">("");
  const [list, setList] = useState(false);
  const [group, setGroup] = useState<ShopPin[]>([]);
  const [mapStatus, setMapStatus] = useState<"loading" | "ready" | "error">("loading");
  const [view, setView] = useState<Viewport>();
  const [attempt, setAttempt] = useState(0);
  const { now, events, retryEvents, shop, shops, venue } = usePlaces(category, shopId, nearbyId);
  const event = Array.isArray(events) ? events.find(e => e.id === eventId) : undefined;
  const store = shop.value === "error" ? null : shop.value;
  const selected = event || store;
  const camera = useVisitCamera(selected ?? venue, !!nearbyId);
  const book = useBook(account.userId, now);
  const search = useSearch(location.position, view);
  const searching = search.open && !details && !nearbyId;
  const result = search.chosen?.id === shopId ? search.chosen : undefined;
  const findItem = result ? search.query?.item_name ?? undefined : undefined;
  function openResult(hit: Hit) {
    search.choose(hit);
    visit("shop", hit.id);
  }

  const browseShops = !!(nearbyId || category);
  const candidates = searching ? search.candidates : browseShops ? shops.value : events;
  const [area, observeOverlay] = usePinArea();
  const pins = useEventPins({
    events: Array.isArray(events) && !browseShops && !searching ? events : [], view, area, now,
    origin: details || browseShops || searching ? undefined : location.origin,
    unavailable: mapStatus === "error", pick, zoomTo: location.zoomTo,
  });
  const active = pins.active && (!details || (event && pins.active.events.includes(event))) ? pins.active : null;
  const visibleShops = browseShops && Array.isArray(shops.value)
    ? shops.value.filter(shop => mapStatus === "error" || view?.visible.has(shop.id)) : [];
  const inView = browseShops ? visibleShops : pins.visible;
  const grouped = visibleShops.filter(shop => group.some(item => item.id === shop.id));

  function switchView(showList: boolean) {
    setGroup([]);
    pins.clear();
    setList(showList);
  }

  const markers = store ? [selectedShop(store)]
    : event ? [eventMarker(active ?? { center: event, events: [event] }, now, true)]
    : !view || details || list || account.open || grouped.length ? []
    : searching ? searchMarkers(search, view, openResult)
    : browseShops ? shopMarkers(visibleShops, view, pick, setGroup)
    : pins.markers();
  if (location.position) {
    markers.unshift({ ...location.position, id: "you", content: <span className="position-dot" role="img" aria-label="Your location" /> });
  }
  const citywide = location.camera && "bounds" in location.camera;
  const exploring = !browseShops && !citywide && !location.origin;
  const failed = shopId ? shop.value === "error" : nearbyId ? events === "error" || shops.value === "error"
    : eventId ? events === "error" : candidates === "error";
  const loading = shopId ? shop.value === undefined : eventId ? !events : !candidates || (!!nearbyId && !events);
  const missing = (details && !selected) || (nearbyId && !venue);

  function close() {
    if (account.open) account.close();
    else if (details) back();
    else if (active) pins.close();
    else if (grouped.length) setGroup([]);
    else if (nearbyId) back();
    else if (searching) search.close();
    else { setList(false); location.dismiss(); }
  }

  function overlay() {
    if (account.open || searching) return null;
    if (failed) return <div className="map-card map-message" role="alert">
      <strong>Couldn’t load {shopId || browseShops ? "shops" : "events"}.</strong>
      <button onClick={shopId ? shop.retry : browseShops && shops.value === "error" ? shops.retry : retryEvents}>Try again</button>
    </div>;
    if (loading) return <span className="map-loading" role="status">Loading…</span>;
    if (missing) return <div className="map-card map-message" role="status">
      <strong>{shopId ? "Shop unavailable" : "This event has ended or is unavailable."}</strong>
      <button onClick={back}>Go back</button>
    </div>;
    if (selected || active) return null;
    if (mapStatus === "error" && !list) {
      return <div className="map-card map-message" role="alert">
        <strong>Map unavailable. Try List or reload the map.</strong>
        <button onClick={() => { setMapStatus("loading"); setAttempt(n => n + 1); }}>Retry</button>
      </div>;
    }
    if (mapStatus === "loading") return <span className="map-loading" role="status">Loading map…</span>;
    if (!inView.length) return <div className="map-card empty" role="status">
      <Image src={garden} alt="" width={56} height={56} unoptimized />
      <div>
        <strong>{nearbyId ? "No nearby shops in view" : category ? `No ${category.toLowerCase()} places in view`
          : citywide ? "No events in NYC in the next 3 months" : exploring ? "No events in this view"
          : "No events nearby in the next 3 months"}</strong>
        {nearbyId ? <button onClick={back}>Back to event <IconArrowRight /></button>
          : <button onClick={() => { setList(false); if (citywide || exploring) location.nearby(); else location.showCity(); }}>
            {citywide || exploring ? "Back to nearby" : "Show all NYC"} <IconArrowRight />
          </button>}
      </div>
    </div>;
    if (grouped.length) return <PlaceList places={grouped} position={location.position} pick={pick} closeGroup={close} />;
    if (list) return <PlaceList places={inView} position={location.position} pick={pick} />;
  }

  function sheet() {
    if (account.open) return account.panel;
    if (selected) return <VisitSheet key={selected.id} place={selected} account={account} findItem={findItem}
      far={!!location.position && distanceMeters(selected, location.position) > 500}
      nearby={event ? () => { switchView(false); visit("nearby", event.id); } : undefined}>
      {result && findItem && <ItemStatus hit={result} item={findItem} />}
      {event ? <EventDetails event={event} now={now} position={location.position} openShop={id => visit("shop", id)} />
        : store && <ShopDetails shop={store} now={now} position={location.position} events={events}
          retryEvents={retryEvents} openEvent={id => visit("event", id)} />}
    </VisitSheet>;
    if (nearbyId && venue) return <section className="nearby-shops">
      <div className="sheet-heading"><h1>Nearby shops</h1><ViewSwitch list={list} setList={switchView} /></div>
      <p>Within 1 km of {venue.venue_name || venue.title}</p>
      <button onClick={back}><IconArrowLeft />Back to event</button>
    </section>;
    if (details || nearbyId) return null;
    if (searching) return <SearchSheet key={search.panel + search.start} search={search} position={location.position} open={openResult} />;
    if (active) return <EventGroupSheet key={active.events[0].id} events={active.events} pick={pick} close={close} />;
    return <ExploreSheet category={category} select={value => { setGroup([]); setCategory(value); }} list={list} setList={switchView}
      search={() => { switchView(false); location.dismiss(); search.edit(""); }} />;
  }

  return <main className="home-screen" onKeyDown={e => { if (e.key === "Escape") close(); }}>
    <section className="map-region" aria-label="Discover places">
      <MapView key={attempt} initialCamera={city} camera={active?.camera ?? camera ?? search.camera ?? pins.camera ?? location.camera}
        candidates={Array.isArray(candidates) ? candidates : empty} markers={markers}
        layers={{ buildings: true }} onStatus={setMapStatus} onVisibleChange={setView}
        onUserMove={() => { pins.clear(); location.pan(); }} />
      <header>
        <div className="area-name">
          {details || nearbyId || searching ? <button className="go-back" aria-label="Back" onClick={close}><IconArrowLeft /></button> : <IconMapPinFilled />}
          <div>{camera || location.area === "New York City" ? "NYC" : pins.nearest ? "Nearest events" : location.area}
            <time className="today">{visitDate.format(now)}</time>
          </div>
        </div>
        <a className="book-button" href="/book">
          <BookIcon size={19} />Book{account.userId && book.summary?.count != null && <b>{book.summary.count}</b>}
        </a>
        {account.button}
      </header>
      {searching && !account.open && <SearchBar search={search} />}
      {location.position && account.ready && book.summary && !details && !nearbyId && !category && !active &&
        !list && !searching && !account.open && <NearbyReminder key={book.day} day={book.day} today={book.summary.today}
          position={location.position} moved={location.setPosition} open={pick} />}
      <div ref={observeOverlay} className="map-overlay">{overlay()}</div>
      {location.message && !camera && <button className="location-notice" onClick={location.dismiss}>
        <span role="status">{location.message}</span><IconX aria-label="Dismiss" />
      </button>}
      <div className="map-footer">
        <MapAttribution />
        {!details && !nearbyId && !searching && (!active && location.zoomOut ?
          <button className="locate" onClick={location.zoomOut}><IconArrowLeft />Zoom out</button>
          : <button className="locate" disabled={location.locating}
            onClick={() => { switchView(false); account.close(); location.locate(); }}>
            <IconLocationFilled />{location.locating ? "Locating…" : "Use my location"}
          </button>)}
      </div>
    </section>
    <div className="home-sheet">{sheet()}</div>
  </main>;
}

export default function Page() {
  return <Suspense><FirstUse>{prime => <Home prime={prime} />}</FirstUse></Suspense>;
}
