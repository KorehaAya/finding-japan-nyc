"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { IconArrowRight, IconLocationFilled, IconMapPinFilled, IconX } from "@tabler/icons-react";
import { useAccount } from "../components/account";
import { ExploreSheet } from "../components/explore-sheet";
import { PlaceDetails, PlaceList, PlacePin } from "../components/places";
import garden from "../docs/design/assets/empty.png";
import { MapAttribution, MapView, type MapMarker } from "../lib/map";
import { city, useLocation } from "./use-location";
import { usePlaces } from "./use-places";
import "./home.css";

const nyDate = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York", weekday: "short", month: "short", day: "numeric",
});

function Today() {
  const [label, setLabel] = useState("");
  useEffect(() => {
    const tick = () => setLabel(nyDate.format(new Date()));
    tick();
    const timer = window.setInterval(tick, 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return label && <span className="today">{label}</span>;
}

export default function Home() {
  const location = useLocation();
  const account = useAccount();
  const { places, category, select } = usePlaces();
  const [list, setList] = useState(false);
  const [active, setActive] = useState("");
  const [mapStatus, setMapStatus] = useState<"loading" | "ready" | "error">("loading");
  const [visible, setVisible] = useState<string[]>([]);
  const [attempt, setAttempt] = useState(0);
  const citywide = location.camera && "bounds" in location.camera;

  const markers = useMemo(() => {
    const points: MapMarker[] = [];
    if (location.position) {
      points.push({ ...location.position, id: "you", content: <span className="position-dot" role="img" aria-label="Your location" /> });
    }
    if (Array.isArray(places)) {
      for (const place of places) {
        points.push({
          id: place.id, lat: place.lat, lng: place.lng,
          content: !list && !account.open && <PlacePin place={place} active={active === place.id}
            pick={() => { setList(false); setActive(active === place.id ? "" : place.id); }} />,
        });
      }
    }
    return points;
  }, [location.position, places, active, list, account.open]);

  const inView = Array.isArray(places)
    ? places.filter(p => mapStatus === "error" || visible.includes(p.id)) : [];
  const selected = inView.find(p => p.id === active);

  function closePanels() {
    account.close();
    setActive("");
    setList(false);
    location.dismiss();
  }

  function overlay() {
    if (account.open) return null;
    if (mapStatus === "error" && !list && !selected) {
      return <div className="map-card map-message" role="alert">
        <strong>Map unavailable. Try List or reload the map.</strong>
        <button onClick={() => { setMapStatus("loading"); setAttempt(n => n + 1); }}>Retry</button>
      </div>;
    }
    if (places === "error") return <div className="map-card map-message" role="alert">
      <strong>Couldn’t load {category ? "shops" : "events"}.</strong>
      <button onClick={() => select(category)}>Try again</button>
    </div>;
    if (!places || mapStatus === "loading") return <span className="map-loading" role="status">Loading map…</span>;
    if (selected) return <PlaceDetails place={selected} close={() => setActive("")} />;
    if (!inView.length) return <div className="map-card empty" role="status">
      <Image src={garden} alt="" width={56} height={56} unoptimized />
      <div>
        <strong>{category ? `No ${category.toLowerCase()} places in view`
          : citywide ? "No upcoming events in NYC" : "No events nearby this week"}</strong>
        {!citywide ? <button onClick={() => { closePanels(); location.showCity(); }}>
          Show all NYC <IconArrowRight />
        </button> : <button onClick={() => { closePanels(); location.nearby(); }}>
          Back to nearby <IconArrowRight />
        </button>}
      </div>
    </div>;
    if (list) return <PlaceList places={inView} pick={place => {
      setList(false);
      setActive(place.id);
      location.focus({ lat: place.lat, lng: place.lng });
    }} />;
    return null;
  }

  return <main className="home-screen" onKeyDown={e => { if (e.key === "Escape") closePanels(); }}>
    <section className="map-region" aria-label="Discover places">
      <MapView key={attempt} initialCamera={city} camera={location.camera} markers={markers}
        layers={{ buildings: true }} onStatus={setMapStatus} onVisibleChange={setVisible}
        onUserMove={() => { setActive(""); location.pan(); }} />
      <header>
        <div className="area-name"><IconMapPinFilled />{location.area}{location.area !== "New York City" && <Today />}</div>
        {account.button}
      </header>
      <div className="map-overlay">{overlay()}</div>
      {location.message && <button className="location-notice" onClick={location.dismiss}>
        <span role="status">{location.message}</span><IconX aria-label="Dismiss" />
      </button>}
      <div className="map-footer">
        <MapAttribution />
        <button className="locate" disabled={location.locating} onClick={() => { closePanels(); location.locate(); }}>
          <IconLocationFilled />{location.locating ? "Locating…" : "Use my location"}
        </button>
      </div>
    </section>
    <div className="home-sheet">
      {account.panel || <ExploreSheet category={category} select={value => { setActive(""); select(value); }}
        list={list} setList={show => { setActive(""); setList(show); }} />}
    </div>
  </main>;
}
