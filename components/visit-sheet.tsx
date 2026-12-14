import { useState, type ReactNode } from "react";
import { IconChevronDown, IconChevronUp } from "@tabler/icons-react";
import type { Place } from "../lib/discovery";
import { VisitActions, type AccountActions } from "./visit-actions";

export function VisitSheet({ place, children, account, nearby, findItem, far }: {
  place: Place; children: ReactNode; account: AccountActions; nearby?: () => void; findItem?: string; far?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const event = "event_type" in place;
  return <section className="visit-sheet" data-expanded={expanded} aria-label={event ? "Event details" : "Shop details"}>
    <div className="sheet-heading">
      <h1>{event ? place.title : place.name}</h1>
      <button aria-label={expanded ? "Collapse" : "Expand"} aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}>
        {expanded ? <IconChevronDown /> : <IconChevronUp />}
      </button>
    </div>
    <div className="visit-body" tabIndex={0}>{children}</div>
    <VisitActions place={place} account={account} nearby={nearby} findItem={findItem} far={far} />
  </section>;
}
