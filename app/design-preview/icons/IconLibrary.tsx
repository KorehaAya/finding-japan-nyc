"use client";

import { useState } from "react";
import Link from "next/link";
import { CultureSpotIcon, MapIcon, MapPin, SearchIcon } from "../../../components/icons";
import { catalog } from "./catalog";
import styles from "./library.module.css";

const groups = [
  { kind: "shop", label: "Shops" },
  { kind: "event", label: "Events" },
  { kind: "ui", label: "UI" },
] as const;
const filters = [{ kind: "all", label: "All" }, ...groups] as const;
const samples = [
  { kind: "shop", name: "books_manga", left: 22, top: 45 },
  { kind: "event", name: "fireworks", left: 46, top: 51 },
  { kind: "shop", name: "cafe_tea", left: 68, top: 31 },
  { kind: "event", name: "market", left: 88, top: 59 },
  { kind: "shop", name: "stationery", left: 28, top: 74 },
] as const;
const sizes = [16, 24, 48];
type Item = (typeof catalog)[number];
type Filter = (typeof filters)[number]["kind"];

function SampleMap() {
  const [active, setActive] = useState("fireworks");
  return (
    <div className={styles.map} role="group" aria-label="Sample data. Select a pin to see its active state.">
      {samples.map(({ left, top, ...pin }) => {
        const selected = pin.name === active;
        const label = catalog.find(item => item.key === pin.name)?.label;
        return (
          <button
            key={pin.name}
            className={styles.marker}
            data-side={pin.name === "stationery" ? "right" : "top"}
            style={{ left: `${left}%`, top: `${top}%` }}
            onClick={() => setActive(pin.name)}
            aria-label={label}
            aria-pressed={selected}
          >
            <MapPin {...pin} selected={selected} />
            {selected && <span className={styles.caption}>{label}</span>}
          </button>
        );
      })}
      <small>Sample data</small>
      <small>© OpenStreetMap contributors · OpenFreeMap</small>
    </div>
  );
}

function Specimen({ item }: { item: Item }) {
  const { Icon } = item;
  const pin = item.kind === "shop" ? { kind: item.kind, name: item.key } as const
    : item.kind === "event" ? { kind: item.kind, name: item.key } as const : null;
  return (
    <li className={styles.row} data-icon={item.key}>
      <div className={styles.name}>
        <strong>{item.label}</strong>
        <code>{item.key}</code>
      </div>
      {(["paper", "ink"] as const).map(bg => (
        <div className={styles[bg]} key={bg} data-surface={bg}>
          {sizes.map(size => <Icon key={size} size={size} title={`${item.label}, ${size}px on ${bg}`} />)}
        </div>
      ))}
      {pin && (
        <div className={styles.pins}>
          <MapPin {...pin} title={`${item.label}, default`} />
          <MapPin {...pin} selected title={`${item.label}, selected`} />
        </div>
      )}
    </li>
  );
}

function Collection({ label, items }: { label: string; items: Item[] }) {
  const showPins = items[0].kind !== "ui";
  return (
    <section className={styles.collection} data-pins={showPins} aria-label={label}>
      <header className={styles.columns}>
        <div>
          <h2>{label}</h2>
          <span className={styles.scale}>16 · 24 · 48 px</span>
        </div>
        {["Paper", "Ink"].map(bg => (
          <div className={styles.legend} key={bg}>
            <strong>{bg}</strong>
            {sizes.map(size => <span key={size}>{size}</span>)}
          </div>
        ))}
        {showPins && (
          <div className={styles.pinLabels}>
            <strong>Map pins</strong>
            <span>Default</span><span>Selected</span>
          </div>
        )}
      </header>
      <ul>{items.map(item => <Specimen item={item} key={item.key} />)}</ul>
    </section>
  );
}

export function IconLibrary() {
  const [group, setGroup] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase().replaceAll("_", " ");
  const matches = catalog.filter(({ label, key, zh }) =>
    `${label} ${key} ${zh}`.toLowerCase().replaceAll("_", " ").includes(term));
  const results = matches.filter(item => group === "all" || item.kind === group);
  return (
    <main className={styles.page} data-direction="A">
      <div className={styles.wrap}>
        <header className={styles.top}>
          <div className={styles.brand}>
            <span className={styles.seal}><CultureSpotIcon size={24} /></span>
            Finding Japan in NYC
          </div>
          <Link href="/design-preview?direction=A"><MapIcon size={18} />Map preview</Link>
        </header>
        <div className={styles.hero}>
          <div className={styles.intro}>
            <p className={styles.eyebrow}>Washi &amp; Sumi</p>
            <h1>Icon library</h1>
            <p className={styles.spec}>{catalog.length} icons <span>24 × 24 grid</span> 1.75 px stroke</p>
          </div>
          <SampleMap />
        </div>
        <div className={styles.controls}>
          <div role="group" aria-label="Filter by category" className={styles.filters}>
            {filters.map(({ kind, label }) => (
              <button key={kind} onClick={() => setGroup(kind)} aria-pressed={group === kind}>
                {label}<span>{kind === "all" ? matches.length : matches.filter(i => i.kind === kind).length}</span>
              </button>
            ))}
          </div>
          <label className={styles.search}>
            <SearchIcon size={18} />
            <input
              type="search"
              aria-label="Search icons by name or key"
              placeholder="Search icons"
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
          </label>
        </div>
        <span role="status" className={styles.srOnly}>{results.length} icons</span>
        {groups.map(({ kind, label }) => {
          const items = results.filter(item => item.kind === kind);
          return items.length > 0 && <Collection key={kind} label={label} items={items} />;
        })}
        {!results.length && (
          <div className={styles.empty}>
            <p>No icons match this search.</p>
            <button onClick={() => { setQuery(""); setGroup("all"); }}>Show all icons</button>
          </div>
        )}
      </div>
    </main>
  );
}
