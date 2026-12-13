"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import { IconBasket, IconLocationFilled, IconBookmark } from "@tabler/icons-react";
import { Action, Freshness, Source, Spectrum, LeadRow, Tag, Seal, Motif } from "./controls";
import { Question } from "./goshuin";

import { motifSet } from "../../lib/stamp-motifs";
import { shops, entries } from "./sample";
import fireworks from "../../docs/design/assets/fireworks.png";
import torii from "../../docs/design/assets/torii.png";
import market from "../../docs/design/assets/market.png";
import garden from "../../docs/design/assets/empty.png";

function Sample({ name, children }: { name: string; children: ReactNode }) {
  return <section className="sample-control" aria-label={name}>{children}</section>;
}

export function Specimens() {
  const [chosen, choose] = useState(false);
  return <main className="proofs kit" data-direction="A">
    <div className="washi samples">
      <Sample name="Primary"><Action><IconLocationFilled />Go</Action></Sample>
      <Sample name="Secondary"><Action secondary><IconBookmark />Save</Action></Sample>
      <Sample name="Chip"><button className="chip"><IconBasket />Grocery</button></Sample>
      <Sample name="Tag"><Tag label="Uji" remove={() => {}} /></Sample>
      {shops.map((s,i) => <Sample key={s.source} name={"Source " + i}><Source shop={s} /></Sample>)}
      {shops.map((s,i) => <Sample key={s.freshness} name={"Freshness " + i}><Freshness shop={s} /></Sample>)}
      <Sample name="List row"><LeadRow shop={shops[0]} number={1} active={chosen} toggle={() => choose(!chosen)} open={() => {}} /></Sample>
      <Sample name="Spectrum"><Spectrum value={24} /></Sample>
      <Sample name="Bottom sheet"><div className="paper-panel example-panel"><div className="handle" /><h3>Explore nearby</h3></div></Sample>
      <Sample name="Question"><Question title="Open today?" options={["Open", "Closed", "Moved"]} /></Sample>
      <Sample name="Stamp seal"><Seal shop={shops[0]} date={entries[0].date} /></Sample>
    </div>
    <div className="washi samples artboard">
      {Object.keys(motifSet).map(key => <Sample key={key} name={"Motif " + key}><Motif kind={key} /></Sample>)}
      {Object.entries({fireworks, torii, market, garden}).map(([key,src]) => (
        <Sample key={key} name={"Art " + key}><Image alt={key} src={src} width={key === "garden" ? 88 : 40} unoptimized /></Sample>
      ))}
    </div>
  </main>;
}
