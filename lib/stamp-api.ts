import { getSupabase } from "./supabase";
import { findIntent } from "./find-intent";
import { answerArgs, readStamp, visitPosition, type Answers, type Stamp } from "./stamps";

type Saved = { ok: true; stamp: Stamp };
type Failure = { ok: false; error: string; distance_m?: number; need_within_m?: number };
export type Collection = (Saved & {
  already_collected: boolean; ask_questions: boolean; ask_found: boolean;
}) | Failure;

const login = { ok: false, error: "not_signed_in" } as const;
const retry = { ok: false, error: "network" } as const;

// Started in the click handler. No subscription, no reuse of the map's location.
export async function collectStamp(owner: string, shop: string, signal: AbortSignal): Promise<Collection> {
  const db = getSupabase();
  if (!db) return login;
  let coords: GeolocationCoordinates;
  try {
    coords = await visitPosition(navigator.geolocation);
  } catch {
    return { ok: false, error: "location_denied" };
  }
  try {
    const { data: auth } = await db.auth.getSession();
    if (signal.aborted || auth.session?.user.id !== owner) return login;
    const intent = findIntent(shop);
    const { data, error, response } = await db.functions.invoke<Collection>("collect-stamp", {
      signal,
      body: {
        shop_id: shop, lat: coords.latitude, lng: coords.longitude, accuracy_m: coords.accuracy,
        ...(intent && { find_item: intent.item_name }),
      },
    });
    if (response?.status === 401 || error?.context?.status === 401) return login;
    if (error || !data) return retry;
    if (!data.ok) return data;
    const stamp = readStamp(data.stamp, owner);
    if (stamp.shop_id !== shop) return retry;
    return { ...data, stamp, ask_found: data.ask_found && !!intent && !!stamp.find_item };
  } catch {
    return retry;
  }
}

export async function answerStamp(owner: string, stamp: Stamp, choices: Answers): Promise<Saved | Failure> {
  const db = getSupabase();
  const args = answerArgs(stamp.id, choices);
  if (!args) return { ok: true, stamp };
  if (!db) return login;
  try {
    const { data, error, status } = await db.rpc("answer_stamp", args);
    if (status === 401) return login;
    if (error || !data) return retry;
    const result = data as unknown as Saved | Failure;
    if (!result.ok) return result;
    const updated = readStamp(result.stamp, owner);
    if (updated.id !== stamp.id) return retry;
    return { ok: true, stamp: updated };
  } catch {
    return retry;
  }
}

export async function loadBook(owner: string, signal: AbortSignal) {
  const db = getSupabase();
  if (!db) throw new Error("Sign in to view your book");
  const pages: Stamp[] = [];
  const size = 250;
  for (let start = 0; ; start += size) {
    const { data, error } = await db.from("stamps")
      .select("id,user_id,shop_id,visit_date,collected_at,design_snapshot,like_level,open_status,tradition_vote,found,find_item")
      .eq("user_id", owner)
      .order("collected_at", { ascending: false }).order("id", { ascending: false })
      .range(start, start + size - 1).abortSignal(signal);
    if (error) throw error;
    pages.push(...data.map(row => readStamp(row, owner)));
    if (data.length < size) return pages;
  }
}
