"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import garden from "../../docs/design/assets/empty.png";
import { useState } from "react";
import {
  IconAntennaBars5, IconArrowRight, IconBasket, IconBattery4Filled,
  IconBooks, IconBuildingStore, IconCalendarEvent, IconChevronRight,
  IconDeviceGamepad2, IconDots, IconHanger, IconHome, IconList, IconLocationFilled,
  IconMap, IconMapPinFilled, IconMasksTheater, IconPencil, IconSearch,
  IconTeapot, IconTorii, IconUser, IconWifi, IconX,
} from "@tabler/icons-react";
import washi from "./washi.webp";
import tokyo from "./tokyo.webp";

type Direction = "A" | "B";

const categories = [
  ["Grocery", IconBasket], ["Stationery", IconPencil], ["Culture", IconMasksTheater],
  ["Books & manga", IconBooks], ["Tea & sweets", IconTeapot],
] as const;
const extra = [
  ["Home goods", IconHome], ["Anime & games", IconDeviceGamepad2], ["Fashion", IconHanger],
] as const;

// The low-fi radial mark, with alternating lengths to read as a burst at 28px.
function Fireworks() {
  return <span className="burst" aria-hidden="true">
    {Array.from({ length: 12 }, (_, i) => <i key={i} style={{ transform: `rotate(${i * 30}deg)` }} />)}
  </span>;
}

const events = [
  { id: "fireworks", title: "Hanabi Night", time: "Sat · 8 PM", glyph: Fireworks, kind: "Fireworks" },
  { id: "gate", title: "Shrine Festival", time: "Sat · 2 PM", glyph: IconTorii, kind: "Torii" },
  { id: "stall", title: "Makers Market", time: "Sun · 11 AM", glyph: IconBuildingStore, kind: "Market" },
] as const;

export function MapCredit() {
  return <div className="credit">
    <span>© OpenStreetMap contributors · OpenFreeMap</span>
    <span className="sample">Sample data</span>
  </div>;
}

export function StatusBar() {
  return <div className="status" aria-hidden="true">
    <span>9:41</span>
    <div className="flex items-center"><IconAntennaBars5 /><IconWifi /><IconBattery4Filled /></div>
  </div>;
}

function CategoryChips({ selected, select }: { selected: string; select: (value: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  function chip([title, Glyph]: (typeof categories | typeof extra)[number]) {
    return <button key={title} type="button" aria-pressed={selected === title}
      className="chip" onClick={() => select(selected === title ? "" : title)}>
      <Glyph aria-hidden="true" />{title}
    </button>;
  }
  return <div className="categories" role="group" aria-label="Place categories">
    <div className="chip-row">{categories.slice(0, 3).map(chip)}</div>
    <div className="chip-row">{categories.slice(3).map(chip)}
      <button type="button" className="chip more" aria-label={expanded ? "Fewer categories" : "More categories"}
        aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {expanded ? <IconX /> : <IconDots />}
      </button>
    </div>
    {expanded && <div className="chip-row extra">{extra.map(chip)}</div>}
  </div>;
}

export function MapHome({ direction, empty }: { direction: Direction; empty: boolean }) {
  // Deterministic, local interactions only. Never read location or send search text.
  const [area, setArea] = useState(empty ? "nearby" : "local");
  const [active, setActive] = useState("");
  const [list, setList] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [notice, setNotice] = useState("");
  const noEvents = area === "nearby";
  const router = useRouter();
  const modern = direction === "B";
  function revealAll() {
    setArea("city");
    setList(false);
    setNotice("Showing events across NYC");
  }
  function browse(value: string) {
    setCategory(value);
    setNotice(value ? `Browsing ${value.toLowerCase()} in ${area === "city" ? "NYC" : "Midtown"}` : "");
  }
  return (
    <article className="phone" data-direction={direction}
      aria-label={`S1 · ${direction} · ${noEvents ? "No nearby events" : "Map home"}`}
      onKeyDown={event => { if (event.key === "Escape") { setNotice(""); setActive(""); setList(false); } }}>
      <div className="map" style={{ backgroundImage: `url("${modern ? tokyo.src : washi.src}")` }}>
        <StatusBar />
        <header className="area-row">
          <div className="area">
            <IconMapPinFilled aria-hidden="true" />
            <div className="area-title">{area === "city" ? "New York City" : modern ? "Midtown, NYC" : "Midtown"}</div>
            {!modern && area !== "city" && <time className="spring-date" dateTime="2027-03-27">Sat, Mar 27</time>}
          </div>
          <button className="profile" aria-label="Profile" onClick={() => setNotice("Hana · Sample profile")}>
            <IconUser />
          </button>
        </header>
        <div className="canvas">
          {!noEvents && !list && events.map(({ id, title, glyph: Symbol, kind, time }) => (
            <button key={id} className={`event ${id}`} aria-pressed={active === id}
              aria-label={`${title} · ${kind} · ${time}`}
              onClick={() => { setNotice(""); setActive(active === id ? "" : id); }}>
              <span className="event-face" aria-hidden="true"><Symbol /></span>
              <span className="event-label">{title}{active === id && <span className="time">{time}</span>}</span>
            </button>
          ))}
          <span className="position" role="img" aria-label="Your sample location"><i /></span>
          {noEvents && <div className="no-events">
            {modern ? <IconCalendarEvent aria-hidden="true" /> : <Image src={garden} alt="" width={56} height={56} unoptimized />}
            <div><strong>No events nearby this week</strong>
              <button onClick={revealAll}>Show all NYC <IconArrowRight aria-hidden="true" /></button>
            </div>
          </div>}
          {list && !noEvents && <div className="event-list">
            <h3>Events this week</h3>
            {events.map(({id, title, time, glyph: Symbol}) =>
              <button key={id} onClick={() => { setActive(id); setList(false); }}>
                <Symbol /><strong>{title}</strong><span>{time}</span><IconChevronRight />
              </button>)}
          </div>}
        </div>
        <div className="map-base">
          <MapCredit />
          <button className="locate" onClick={() => {
            setArea(empty ? "nearby" : "local"); setList(false); setActive(""); setNotice("Centered on your sample location");
          }}><IconLocationFilled aria-hidden="true" />Use my location</button>
        </div>
        {notice && <button className="notice" onClick={() => setNotice("")}>
          <span role="status">{notice}</span><IconX aria-label="Dismiss" /></button>}
      </div>
      <section className="sheet">
        <div className="handle" aria-hidden="true" />
        <div className="heading">
          <h3>Explore nearby</h3>
          <div className="switch" role="group" aria-label="Event view">
            <button aria-pressed={!list} onClick={() => setList(false)}><IconMap />Map</button>
            <button aria-pressed={list} onClick={() => setList(true)}><IconList />List</button>
          </div>
        </div>
        <CategoryChips selected={category} select={browse} />
        <form role="search" onSubmit={event => {
          event.preventDefault();
          const term = query.trim().toLowerCase();
          if (!term) return;
          if (!modern && /\bmatcha\b/.test(term)) {
            router.push("/design-preview?screen=results");
            return;
          }
          const match = events.find(item => (item.title + " " + item.kind).toLowerCase().includes(term));
          if (match && !noEvents) { setActive(match.id); setList(false); setNotice(""); }
          else setNotice("No matching sample events");
        }}>
          <IconSearch aria-hidden="true" />
          <input type="search" placeholder="Search an item or place" aria-label="Search an item or place"
            value={query} onChange={event => setQuery(event.target.value)} />
          <button type="submit" aria-label="Search" onClick={event => {
            if (!query.trim()) event.currentTarget.form?.querySelector("input")?.focus();
          }}><IconArrowRight /></button>
        </form>
        <div className="home" aria-hidden="true" />
      </section>
    </article>
  );
}
