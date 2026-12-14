import { useEffect, useState } from "react";
import { directionsUrl } from "../lib/directions";
import type { Place } from "../lib/discovery";
import { getSupabase } from "../lib/supabase";
import { rememberFindIntent } from "../lib/find-intent";
import { CollectStamp } from "./collect-stamp";
import { DirectionsIcon, SaveIcon, SavedIcon } from "./icons";

export type AccountActions = { userId?: string; promptSave: () => void; promptCollect: (renew?: boolean) => void };

function SaveButton({ target, id, account, onSave }: {
  target: "shop" | "event"; id: string; account: AccountActions; onSave?: () => void;
}) {
  const { userId } = account;
  const [saved, setSaved] = useState<boolean | null>(null);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const db = getSupabase();
    if (!userId || !db) return;
    const controller = new AbortController();
    db.from("saves").select("target_id")
      .match({ user_id: userId, target_type: target, target_id: id })
      .abortSignal(controller.signal).maybeSingle()
      .then(({ error, data }) => {
        if (controller.signal.aborted) return;
        if (error) setFailed(true);
        else setSaved(!!data);
      });
    return () => controller.abort();
  }, [userId, target, id, attempt]);

  async function toggle() {
    if (!userId || saved === false) onSave?.();
    const db = getSupabase();
    if (!userId || !db) return account.promptSave();
    setFailed(false);
    if (saved === null) {
      setAttempt(n => n + 1);
      return;
    }
    setPending(true);
    const row = { user_id: userId, target_type: target, target_id: id };
    const { error } = saved ? await db.from("saves").delete().match(row)
      : await db.from("saves").insert(row);
    if (!error || (!saved && error.code === "23505")) setSaved(!saved);
    else setFailed(true);
    setPending(false);
  }

  return <>
    <button className="save-action" aria-pressed={!!saved} onClick={toggle}
      disabled={pending || (!!userId && saved === null && !failed)}>
      {saved ? <SavedIcon size={20} /> : <SaveIcon size={20} />}
      {failed ? "Retry" : saved ? "Saved" : "Save"}
    </button>
    {failed && <p role="alert">Couldn’t update your saves. Please retry.</p>}
  </>;
}

export function VisitActions({ place, account, nearby, findItem, far }: {
  place: Place; account: AccountActions; nearby?: () => void; findItem?: string; far?: boolean;
}) {
  const event = "event_type" in place;
  // Only Find results supply an item. A map category or event is not a search.
  const remember = !event && findItem ? () => rememberFindIntent(place.id, findItem) : undefined;
  return <div className="visit-actions">
    <a className="go-action" target="_blank" rel="noopener noreferrer" onClick={remember}
      title="Get directions in Google Maps" href={directionsUrl(place.lat, place.lng)}>
      <DirectionsIcon size={20} />Go
    </a>
    <SaveButton key={`${place.id}:${account.userId}`} account={account} onSave={remember}
      id={place.id} target={event ? "event" : "shop"} />
    {!event && <CollectStamp key={account.userId} shop={place} owner={account.userId} signIn={account.promptCollect} />}
    {!event && far && <p className="stamp-distance">Collect when you’re within 500 m</p>}
    {nearby && <button className="nearby-action" onClick={nearby}>See nearby shops</button>}
  </div>;
}
