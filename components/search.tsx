import { useLayoutEffect, useRef, useState } from "react";
import {
  IconArrowRight, IconCheck, IconChevronRight, IconCopy, IconInfoCircle, IconPlus, IconSearch, IconSparkles, IconX,
} from "@tabler/icons-react";
import type { SearchState } from "../app/use-search";
import { SaveIcon, SearchIcon, shopIcons } from "./icons";
import { shopLabels } from "./places";
import { Matches, type ResultProps } from "./search-results";

type Props = { search: SearchState };

export function SearchBar({ search }: Props) {
  const field = useRef<HTMLInputElement>(null);
  const tagRow = useRef<HTMLDivElement>(null);
  const previousCount = useRef(0);
  const { query, panel } = search;
  const typing = panel === "typing";
  const count = query?.tags.length ?? 0;
  useLayoutEffect(() => {
    // Start with the first parsed tag, then keep an appended detail in view.
    const row = tagRow.current;
    if (row && previousCount.current && count > previousCount.current) row.scrollLeft = row.scrollWidth;
    previousCount.current = count;
  }, [count]);
  return <div className="search-bar">
    <form role="search" onSubmit={event => {
      event.preventDefault();
      if (!typing) return;
      if (search.text.trim()) field.current?.blur();
      void search.submit(search.text);
    }}>
      <IconSearch />
      <input autoFocus={typing} ref={field} type="search" enterKeyHint="search" maxLength={200}
        autoComplete="off" placeholder="Search an item or place" aria-label="Search an item or place"
        value={search.text} onChange={e => search.edit(e.target.value)} />
      {typing ? <button type="submit" aria-label="Search"><IconArrowRight /></button> :
        <button type="button" aria-label="Clear search" onClick={() => {
          search.edit(""); field.current?.focus();
        }}><IconX /></button>}
    </form>
    {query?.mode === "item" && <div className="search-tags" role="group" aria-label="Search details"
      data-wrap={!search.total && !search.loading}>
      <div ref={tagRow}>{query.tags.map(tag => <button key={tag} title={tag} aria-label={`Remove ${tag}`} onClick={() => search.remove(tag)}>
        <span>{tag.charAt(0).toUpperCase() + tag.slice(1)}</span><IconX />
      </button>)}</div>
      <button onClick={() => search.show("detail")}><IconPlus />Add detail</button>
    </div>}
  </div>;
}

function Details({ search }: Props) {
  const [value, setValue] = useState("");
  const tags = search.query!.tags.map(tag => tag.toLowerCase());
  const duplicate = tags.includes(value.trim().toLowerCase());
  const picks = /tea|matcha|抹茶/i.test(search.text + " " + tags.join(" "))
    ? ["40 g", "Organic", "Ceremonial"] : [];
  return <>
    <div className="sheet-heading"><h1>Add a detail</h1>
      <button aria-label="Close details" onClick={search.close}><IconX /></button>
    </div>
    <p className="search-note"><IconSparkles />{search.query?.fallback ?
      "These keywords come from your search." : "AI suggested the tags above."} Tap × to remove one.</p>
    <form role="search" onSubmit={e => { e.preventDefault(); search.add(value.trim()); }}>
      <input autoFocus aria-label="New detail" placeholder="Size, brand or flavor" value={value} maxLength={40}
        onChange={e => setValue(e.target.value)} />
      <button type="submit" aria-label="Add" disabled={!value.trim() || duplicate}><IconPlus /></button>
    </form>
    {duplicate && <p role="status">This detail is already in your search.</p>}
    {!!picks.length && <div className="detail-picks">
      {picks.filter(pick => !tags.includes(pick.toLowerCase())).map(pick =>
        <button key={pick} onClick={() => search.add(pick)}><IconPlus />{pick}</button>)}
    </div>}
    <button className="primary-button" onClick={search.close}>{search.total ?
      `Show ${search.total} ${search.total === 1 ? "place" : "places"}` : "See options"}<IconArrowRight /></button>
  </>;
}

function NoMatches({ search }: Props) {
  const { query, suggestion } = search;
  const category = query?.mode === "item" && query.category;
  const Glyph = shopIcons[category || "other"];
  const detail = suggestion?.tag || query?.tags.at(-1);
  const label = category === "cafe_tea" ? "tea shops" : category ? shopLabels[category].toLowerCase() + " places" : "places";
  return <>
    <h1>No matches nearby</h1>
    <p>No shop matched all your details.</p>
    <div className="next-steps">
      <button onClick={() => detail ? search.remove(detail) : search.edit(search.text)}>
        <IconX /><span>{detail ? `Remove “${detail}”` : "Edit your search"}<small>
          {suggestion?.gain ? `Best next step · See ${suggestion.gain} ${suggestion.gain === 1 ? "match" : "matches"}`
            : "Try fewer details"}
        </small></span><IconChevronRight />
      </button>
      <button onClick={search.browse}>
        <Glyph size={22} /><span>Show nearby {label}<small>{category ? "Browse the same category" : "Browse all categories"}</small></span>
        <IconChevronRight />
      </button>
      <button onClick={() => search.show("card")}>
        <SaveIcon size={22} /><span>Send a find card<small>Prepare a question for a shop</small></span><IconChevronRight />
      </button>
    </div>
  </>;
}

// F7 delivery is not live. Keep the editable draft local until the user copies it.
function FindCard({ search }: Props) {
  const [message, setMessage] = useState(`Do you have ${search.query?.item_name || search.text} in stock?`);
  const [status, setStatus] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText([search.text, search.query?.tags.join(" · "), message.trim()].filter(Boolean).join("\n"));
      setStatus("Copied");
    } catch { setStatus("Select the message and copy it to share."); }
  }
  return <>
    <h1>Send a find card</h1>
    <p>Direct sending isn’t available yet. Copy your request to share it with a shop.</p>
    <strong>{search.text}</strong>
    <textarea aria-label="Message" value={message} onChange={e => { setMessage(e.target.value); setStatus(""); }} />
    <button className="primary-button" onClick={copy} disabled={!message.trim()}>
      {status === "Copied" ? <><IconCheck />Copied</> : <><IconCopy />Copy find card</>}
    </button>
    {status && status !== "Copied" && <p role="status">{status}</p>}
    <button className="cancel-card" onClick={search.close}>Cancel</button>
  </>;
}

export function SearchSheet({ search, position, open }: ResultProps) {
  const { panel, query } = search;
  return <section className="search-sheet" aria-label="Find places" data-panel={panel}>
    {panel === "typing" ? <>
      <h1>Search for anything</h1>
      <p role="status">{search.error || "Try a product, a shop or a category."}</p>
      {["Uji matcha tin for a gift", "抹茶 tin", "Yuzu matcha"].map(value =>
        <button key={value} className="suggestion" onClick={() => search.submit(value)}>
          <SearchIcon size={18} />{value}<IconArrowRight />
        </button>)}
    </> : panel === "detail" ? <Details search={search} /> : panel === "card" ? <FindCard search={search} /> :
      <>
        {query?.fallback && <p className="search-note" role="status"><IconInfoCircle />Showing simple matches.</p>}
        {search.loading ? <h1 role="status">{panel === "parsing" ? "Reading your search…" : "Finding places…"}</h1> :
          search.failed ? <>
            <h1 role="alert">Couldn’t load places</h1>
            <p>Check your connection and try again.</p>
            <button className="primary-button" onClick={search.retry}>Try again</button>
          </> : !search.total ? <NoMatches search={search} /> :
            <Matches search={search} position={position} open={open} />}
      </>}
  </section>;
}
