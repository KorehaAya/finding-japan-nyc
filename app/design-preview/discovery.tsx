"use client";

import { useState } from "react";
import {
  IconArrowLeft, IconArrowRight, IconBookmark, IconBookmarkFilled,
  IconCalendarEvent, IconChevronDown, IconChevronUp, IconLocationFilled,
  IconMapPinFilled, IconMessageCircle, IconPlus, IconRosetteDiscountCheckFilled, IconSearch, IconX,
} from "@tabler/icons-react";
import { Action, Back, Freshness, LeadRow, Shell, Source, Spectrum, Tag } from "./controls";
import { shops, tags, type Shop } from "./sample";
import { directionsUrl } from "../../lib/directions";

function Marker({ number, place, click }: { number: number; place: string; click: () => void }) {
  return <button className={`marker pin-${number}`} aria-label={place} onClick={click}>
    <IconMapPinFilled /><span>{number}</span>
  </button>;
}

export function Results({ preselected = false }: { preselected?: boolean }) {
  const [chosen, setChosen] = useState<number[]>(preselected ? [0, 1] : []);
  const [filters, setFilters] = useState(tags);
  const [extra, setExtra] = useState(false);
  const [compare, setCompare] = useState(false);
  const [shop, setShop] = useState<Shop | null>(null);
  const [detail, setDetail] = useState("");
  if (shop) return <ShopPage shop={shop} onBack={() => setShop(null)} />;
  const toggle = (id: number) => setChosen(current => current.includes(id)
    ? current.filter(n => n !== id) : [...current.slice(-1), id]);
  return <Shell title={preselected ? "S5 · Two selected" : "S5 · Matcha results"}
    header={<>
      <div className="search-summary"><Back /><div><IconSearch />uji matcha tin for a gift</div></div>
      <div className="filter-group" role="group" aria-label="Search details">
        {filters.map(tag => <Tag key={tag} label={tag} remove={() => setFilters(filters.filter(t => t !== tag))} />)}
        <button className="add-detail" onClick={() => setExtra(!extra)}><IconPlus />Add detail</button>
      </div>
      {extra && <form className="extra-form" onSubmit={e => {
        e.preventDefault();
        if (detail.trim() && !filters.includes(detail.trim())) setFilters([...filters, detail.trim()]);
        setDetail(""); setExtra(false);
      }}>
        <input aria-label="New detail" placeholder="Add a detail" maxLength={14} value={detail} onChange={e => setDetail(e.target.value)} />
        <button aria-label="Add"><IconArrowRight /></button>
      </form>}
    </>}
    controls={<>
      <div className="other-pins" aria-hidden="true"><IconMapPinFilled /><IconMapPinFilled /><IconMapPinFilled /></div>
      {shops.map((s, i) => <Marker key={s.name} place={s.name} number={i + 1} click={() => setShop(s)} />)}
    </>}>
    <section className="paper-panel results" aria-label="Results sheet">
      <div className="handle" />
      <div className="heading"><h3>{compare ? "Compare shops" : "3 places to try"}</h3>
        {compare ? <button className="text-link" onClick={() => setCompare(false)}>Back to list</button>
          : <span className="aside">{chosen.length}/2 selected</span>}
      </div>
      {compare ? <div className="compare-grid">{chosen.map(i => <div key={i}>
        <strong>{shops[i].name}</strong><span>{shops[i].miles} mi</span><span>Open until {shops[i].closes}</span>
        <Source shop={shops[i]} />Seen {shops[i].age} ago<Freshness shop={shops[i]} />
        <Spectrum value={shops[i].tradition} />
        <Action onClick={() => setShop(shops[i])}>View shop</Action>
      </div>)}</div> : <>
        {shops.map((s, i) => <LeadRow key={s.name} number={i + 1} shop={s} active={chosen.includes(i)}
          toggle={() => toggle(i)} open={() => setShop(s)} />)}
        {chosen.length === 2 ? <Action onClick={() => setCompare(true)}>Compare 2 shops <IconArrowRight /></Action>
          : <p className="compare-hint">Select two shops to compare.</p>}
      </>}
      <div className="home" />
    </section>
  </Shell>;
}

export function ShopPage({ shop, onBack }: { shop: Shop; onBack?: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const [saved, setSaved] = useState(false);
  const [info, setInfo] = useState("");
  const [hours, setHours] = useState(false);
  return <Shell title={shop.claimed ? "S3 · Claimed" : "S3 · Unclaimed"}
    header={<div className="shop-nav">{onBack ?
      <button className="round-control" aria-label="Back" onClick={onBack}><IconArrowLeft /></button> :
      <Back href="?screen=results" />}<span>Midtown</span><time className="spring-date" dateTime="2027-03-27">Sat, Mar 27</time></div>}
    controls={<div className={`spot pin-${shops.findIndex(place => place.name === shop.name) + 1}`} aria-label={shop.name} role="img"><IconMapPinFilled /></div>}>
    <section className={`paper-panel shop ${expanded ? "expanded" : ""}`} aria-label={shop.name}>
      <div className="handle" />
      <div className="heading"><h3>{shop.name}</h3>
        <button className="expand" aria-expanded={expanded} aria-label={expanded ? "Collapse" : "Expand"}
          onClick={() => setExpanded(!expanded)}>{expanded ? <IconChevronDown /> : <IconChevronUp />}</button>
      </div>
      <div className="shop-meta">
        {shop.claimed && <span className="verified"><IconRosetteDiscountCheckFilled />Verified</span>}
        <span>Midtown · {shop.miles} mi</span>
      </div>
      <button className="opening" aria-expanded={hours} onClick={() => setHours(!hours)}>
        <strong>Open now</strong><span>10 AM – {shop.closes}</span><IconChevronDown />
      </button>
      {hours && <p className="weekly">Mon–Sat 10 AM – {shop.closes} · Sun 11 AM – 5 PM</p>}
      <div className="sighting">
        <div className="heading"><b>Uji matcha tin</b><Source shop={shop} /></div>
        <div className="age">Seen {shop.age} ago <Freshness shop={shop} /></div>
      </div>
      <div className="shop-detail">
        <h4>Why go</h4><div className="why">{shop.reasons.map(r => <span key={r}>{r}</span>)}</div>
      </div>
      <div className="shop-detail">
        <div className="heading"><h4>Tradition</h4><small>{shop.visits} visits this month</small></div>
        <Spectrum value={shop.tradition} />
      </div>
      <div className="event-item"><IconCalendarEvent />
        <div><b>{shop.event}</b><span>{shop.time} · Official · Updated Mar 26</span></div>
      </div>
      {expanded && <div className="expanded-note">Today’s hours and events are samples. Check with the shop before making a special trip.</div>}
      <div className="actions">
        <a className="action primary" target="_blank" rel="noopener noreferrer"
          href={directionsUrl(shop.lat, shop.lng)}
          title={`Google Maps directions to ${shop.name} (sample location)`}>
          <IconLocationFilled aria-hidden="true" />Go
        </a>
        <Action secondary onClick={() => setSaved(!saved)}>{saved ? <IconBookmarkFilled /> : <IconBookmark />}{saved ? "Saved" : "Save"}</Action>
        {shop.claimed && <Action secondary onClick={() => setInfo("Sample question · Do you have Uji matcha tins today?")}><IconMessageCircle />Ask the shop</Action>}
      </div>
      {info && <button className="notice" onClick={() => setInfo("")}>{info}<IconX /></button>}
      <div className="home" />
    </section>
  </Shell>;
}
