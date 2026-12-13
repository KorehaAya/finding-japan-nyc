"use client";

import { IconArrowRight, IconList, IconMap, IconSearch } from "@tabler/icons-react";
import { useState } from "react";
import type { Category } from "../lib/discovery";
import { CategoryChips } from "./category-chips";

export function ViewSwitch({ list, setList }: { list: boolean; setList: (show: boolean) => void }) {
  return <div className="view-switch" role="group" aria-label="View">
    <button aria-pressed={!list} onClick={() => setList(false)}><IconMap />Map</button>
    <button aria-pressed={list} onClick={() => setList(true)}><IconList />List</button>
  </div>;
}

export function ExploreSheet({ category, select, list, setList }: {
  category: Category | "";
  select: (category: Category | "") => void;
  list: boolean;
  setList: (show: boolean) => void;
}) {
  const [notice, setNotice] = useState(false);
  return <section className="explore" aria-label="Explore nearby">
    <div className="sheet-heading">
      <h1>Explore nearby</h1>
      <ViewSwitch list={list} setList={setList} />
    </div>
    <CategoryChips selected={category} select={select} />
    <form role="search" onSubmit={event => {
      event.preventDefault();
      const input = event.currentTarget.querySelector("input")!;
      if (!input.value.trim()) input.focus();
      else setNotice(true);
    }}>
      <IconSearch />
      <input type="search" placeholder="Search an item or place" aria-label="Search an item or place"
        onChange={() => setNotice(false)} />
      <button aria-label="Search"><IconArrowRight /></button>
    </form>
    {notice && <p role="status">Search is coming soon. Try a category above.</p>}
  </section>;
}
