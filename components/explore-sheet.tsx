"use client";

import { IconArrowRight, IconList, IconMap, IconSearch } from "@tabler/icons-react";
import type { Category } from "../lib/discovery";
import { CategoryChips } from "./category-chips";

export function ViewSwitch({ list, setList }: { list: boolean; setList: (show: boolean) => void }) {
  return <div className="view-switch" role="group" aria-label="View">
    <button aria-pressed={!list} onClick={() => setList(false)}><IconMap />Map</button>
    <button aria-pressed={list} onClick={() => setList(true)}><IconList />List</button>
  </div>;
}

export function ExploreSheet({ category, select, list, setList, search }: {
  category: Category | "";
  select: (category: Category | "") => void;
  list: boolean;
  setList: (show: boolean) => void;
  search: () => void;
}) {
  return <section className="explore" aria-label="Explore nearby">
    <div className="sheet-heading">
      <h1>Explore nearby</h1>
      <ViewSwitch list={list} setList={setList} />
    </div>
    <CategoryChips selected={category} select={select} />
    <button className="open-search" onClick={search}>
      <IconSearch />Search an item or place<i><IconArrowRight /></i>
    </button>
  </section>;
}
