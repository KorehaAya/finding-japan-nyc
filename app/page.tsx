"use client";

import Image from "next/image";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { IconArrowLeft, IconArrowRight, IconLocationFilled, IconMapPinFilled, IconX } from "@tabler/icons-react";
import { useAccount } from "../components/account";
import { EventDetails } from "../components/event-details";
import { ExploreSheet, ViewSwitch } from "../components/explore-sheet";
import { PlaceList, placeMarkers, shopMarkers } from "../components/places";
import { ShopDetails } from "../components/shop-details";
import { VisitSheet } from "../components/visit-sheet";
import garden from "../docs/design/assets/empty.png";
import type { Category, Place, ShopPin } from "../lib/discovery";
import { eventsInView } from "../lib/events";
import { MapAttribution, MapView, type Viewport } from "../lib/map";
import { visitDate } from "../lib/visit";
import { city, useLocation, useVisitCamera } from "./use-location";
import { usePlaces } from "./use-places";
import "./home.css";
import "./visits.css";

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

function Home() {
  const params = useSearchParams();
  const eventId = params.get("event");
  const shopId = !eventId ? params.get("shop") : null;
  const nearbyId = !eventId && !shopId ? params.get("nearby") : null;
  const details = !!(shopId || eventId);
  const location = useLocation();
  const account = useAccount();
  const [category, setCategory] = useState<Category | "">("");
  const [list, setList] = useState(false);
  const [group, setGroup] = useState<ShopPin[]>([]);
  function switchView(showList: boolean) {
    setGroup([]);
    setList(showList);
  }
  const [mapStatus, setMapStatus] = useState<"loading" | "ready" | "error">("loading");
  const [view, setView] = useState<Viewport>({ width: 0, height: 0, visible: new Map() });
  const [attempt, setAttempt] = useState(0);
  const { now, events, retryEvents, shop, shops, venue } = usePlaces(category, shopId, nearbyId);
  const event = Array.isArray(events) ? events.find(e => e.id === eventId) : undefined;
  const store = shop.value === "error" ? null : shop.value;
  const selected = event || store;
  const camera = useVisitCamera(selected ?? venue, !!nearbyId);

  const browseShops = !!(nearbyId || category);
  const candidates = browseShops ? shops.value : events;
  const visible = (p: Place) => mapStatus === "error" || view.visible.has(p.id);
  const visibleShops = browseShops && Array.isArray(shops.value) ? shops.value.filter(visible) : [];
  const inView = browseShops ? visibleShops : Array.isArray(events) ? eventsInView(events.filter(visible), now) : [];
  const grouped = visibleShops.filter(shop => group.some(item => item.id === shop.id));
  const markers = selected ? placeMarkers([selected], view, now, true, pick)
    : details || list || account.open || grouped.length ? []
    : browseShops ? shopMarkers(visibleShops, view, pick, setGroup)
    : placeMarkers(inView, view, now, false, pick);
  if (location.position) {
    markers.unshift({ ...location.position, id: "you", content: <span className="position-dot" role="img" aria-label="Your location" /> });
  }
  const citywide = location.camera && "bounds" in location.camera;
  const failed = shopId ? shop.value === "error" : nearbyId ? events === "error" || shops.value === "error"
    : eventId ? events === "error" : candidates === "error";
  const loading = shopId ? shop.value === undefined : eventId ? !events : !candidates || (!!nearbyId && !events);
  const missing = (details && !selected) || (nearbyId && !venue);

  function close() {
    if (account.open) account.close();
    else if (details) back();
    else if (grouped.length) setGroup([]);
    else if (nearbyId) back();
    else { setList(false); location.dismiss(); }
  }

  function overlay() {
    if (account.open) return null;
    if (failed) return <div className="map-card map-message" role="alert">
      <strong>Couldn’t load {shopId || browseShops ? "shops" : "events"}.</strong>
      <button onClick={shopId ? shop.retry : browseShops && shops.value === "error" ? shops.retry : retryEvents}>Try again</button>
    </div>;
    if (loading) return <span className="map-loading" role="status">Loading…</span>;
    if (missing) return <div className="map-card map-message" role="status">
      <strong>{shopId ? "Shop unavailable" : "This event has ended or is unavailable."}</strong>
      <button onClick={back}>Go back</button>
    </div>;
    if (selected) return null;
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
          : citywide ? "No events in NYC in the next 3 months" : "No events nearby in the next 3 months"}</strong>
        {nearbyId ? <button onClick={back}>Back to event <IconArrowRight /></button>
          : <button onClick={() => { setList(false); if (citywide) location.nearby(); else location.showCity(); }}>
            {citywide ? "Back to nearby" : "Show all NYC"} <IconArrowRight />
          </button>}
      </div>
    </div>;
    if (grouped.length) return <PlaceList places={grouped} position={location.position} pick={pick} closeGroup={close} />;
    if (list) return <PlaceList places={inView} position={location.position} pick={pick} />;
  }

  function sheet() {
    if (account.open) return account.panel;
    if (selected) return <VisitSheet key={selected.id} place={selected} account={account}
      nearby={event ? () => { switchView(false); visit("nearby", event.id); } : undefined}>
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
    return <ExploreSheet category={category} select={value => { setGroup([]); setCategory(value); }} list={list} setList={switchView} />;
  }

  return <main className="home-screen" onKeyDown={e => { if (e.key === "Escape") close(); }}>
    <section className="map-region" aria-label="Discover places">
      <MapView key={attempt} initialCamera={city} camera={camera ?? location.camera}
        candidates={Array.isArray(candidates) ? candidates : empty} markers={markers}
        layers={{ buildings: true }} onStatus={setMapStatus} onVisibleChange={setView}
        onUserMove={location.pan} />
      <header>
        <div className="area-name">
          {details || nearbyId ? <button className="go-back" aria-label="Back" onClick={close}><IconArrowLeft /></button> : <IconMapPinFilled />}
          {camera ? "New York City" : location.area}
          {!camera && location.area !== "New York City" && <span className="today">{visitDate.format(now)}</span>}
        </div>
        {account.button}
      </header>
      <div className="map-overlay">{overlay()}</div>
      {location.message && !camera && <button className="location-notice" onClick={location.dismiss}>
        <span role="status">{location.message}</span><IconX aria-label="Dismiss" />
      </button>}
      <div className="map-footer">
        <MapAttribution />
        {!details && !nearbyId && <button className="locate" disabled={location.locating}
          onClick={() => { switchView(false); account.close(); location.locate(); }}>
          <IconLocationFilled />{location.locating ? "Locating…" : "Use my location"}
        </button>}
      </div>
    </section>
    <div className="home-sheet">{sheet()}</div>
  </main>;
}

export default function Page() {
  return <Suspense><Home /></Suspense>;
}
