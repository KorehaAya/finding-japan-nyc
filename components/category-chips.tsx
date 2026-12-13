"use client";

import { useState } from "react";
import {
  IconBasket, IconBooks, IconDeviceGamepad2, IconDots, IconHanger,
  IconHome, IconMasksTheater, IconPencil, IconTeapot, IconX,
} from "@tabler/icons-react";
import type { Category } from "../lib/discovery";

const categories = [
  ["Grocery", IconBasket], ["Stationery", IconPencil], ["Culture", IconMasksTheater],
  ["Books & manga", IconBooks], ["Tea & sweets", IconTeapot],
] as const;
const extra = [
  ["Home goods", IconHome], ["Anime & games", IconDeviceGamepad2], ["Fashion", IconHanger],
] as const;

export function CategoryChips({ selected, select }: {
  selected: string;
  select: (value: Category | "") => void;
}) {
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
        aria-expanded={expanded} onClick={() => {
          if (expanded && extra.some(([title]) => title === selected)) select("");
          setExpanded(!expanded);
        }}>
        {expanded ? <IconX /> : <IconDots />}
      </button>
    </div>
    {expanded && <div className="chip-row extra">{extra.map(chip)}</div>}
  </div>;
}
