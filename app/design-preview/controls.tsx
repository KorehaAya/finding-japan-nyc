import Image from "next/image";
import { type ReactNode } from "react";
import { IconArrowLeft, IconCheck, IconX } from "@tabler/icons-react";
import washi from "./washi.webp";
import { StatusBar } from "./map-home";
import { type Shop } from "./sample";
import { motifSet } from "./motifs";

export function Phone({ children, label }: { children: ReactNode; label: string }) {
  return <article className="phone washi" data-direction="A" aria-label={label}>{children}</article>;
}

export function Action({ children, onClick, secondary = false }: {
  children: ReactNode; onClick?: () => void; secondary?: boolean;
}) {
  return <button className={secondary ? "action outline-action" : "action primary"} onClick={onClick}>{children}</button>;
}

export function Back({ href = "/design-preview" }: { href?: string }) {
  return <a className="round-control" aria-label="Back" href={href}><IconArrowLeft /></a>;
}

export function Shell({ children, header, controls, title }: {
  children: ReactNode; header: ReactNode; controls: ReactNode; title: string;
}) {
  return <Phone label={title}>
    <div className="street-view" style={{ backgroundImage: `url("${washi.src}")` }}>
      <StatusBar />{header}{controls}
      <div className="credit"><span>Google Maps</span><span className="sample">Sample data</span></div>
    </div>
    {children}
  </Phone>;
}

export function Tag({ label, remove }: { label: string; remove: () => void }) {
  return <button className="tag" aria-label={`Remove ${label}`} onClick={remove}>{label}<IconX /></button>;
}

export function Source({ shop }: { shop: Shop }) {
  return <span className="source" data-kind={shop.source}>{shop.source}</span>;
}

export function Freshness({ shop }: { shop: Shop }) {
  return <span className="freshness" data-state={shop.freshness}>{shop.freshness}</span>;
}

export function Spectrum({ value }: { value: number }) {
  return <div className="spectrum" aria-label="Tradition spectrum">
    <span>Traditional</span>
    <div className="axis"><i style={{ left: value + "%" }} /></div>
    <span>Modern / fusion</span>
  </div>;
}

export function LeadRow({ shop, number, active, toggle, open }: {
  shop: Shop; number: number; active: boolean; toggle: () => void; open: () => void;
}) {
  return <section className="lead-row" aria-label={shop.name} data-state={shop.freshness}>
    <button className="lead-main" onClick={open}>
      <span className="row-title"><span className="order">{number}</span>
        <strong>{shop.name}</strong><span>{shop.miles} mi</span>
      </span>
      <span className="row-details"><Source shop={shop} /><span>Seen {shop.age} ago</span></span>
      <Freshness shop={shop} />
    </button>
    <button className="select-shop" role="checkbox" aria-checked={active} aria-label={`Compare ${shop.name}`} onClick={toggle}>
      <span>{active && <IconCheck />}</span>
    </button>
  </section>;
}

export function Motif({ kind }: { kind: string }) {
  return <Image src={motifSet[kind as keyof typeof motifSet] ?? motifSet.other} alt="" unoptimized width={64} height={64} />;
}

export function Seal({ shop, date, favorite = false }: { shop: Shop; date: string; favorite?: boolean }) {
  // Keep each imprint at the same angle when its page opens again.
  const seed = Array.from(`${shop.name}@${date}`).reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) % 11, 0);
  return <section aria-label={`Goshuin · ${shop.name}`} className="seal"
    style={{ transform: `rotate(${seed - 5}deg)` }}>
    <div className="ring">
      <strong>{shop.name}</strong>
      <div className="crest"><b lang="ja">来</b><Motif kind={shop.motif} /><b lang="ja">店</b></div>
      <span className="seal-date">{date}</span>
      <span className="seal-type">Visited</span>
    </div>
    {favorite && <span className="favorite"><Motif kind="other" /></span>}
  </section>;
}
