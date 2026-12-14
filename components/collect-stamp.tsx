"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { IconCheck, IconLocationOff, IconX } from "@tabler/icons-react";
import { storeStamp } from "../lib/book-cache";
import { answerStamp, collectStamp, type Collection } from "../lib/stamp-api";
import { bookPage, type Answers } from "../lib/stamps";
import { BookIcon, LocationIcon, StampIcon } from "./icons";
import { StampQuestions } from "./stamp-questions";
import { StampSeal } from "./stamp-seal";
import styles from "./stamp.module.css";

type Result = Extract<Collection, { ok: true }>;
type Problem = Extract<Collection, { ok: false }>;
type Request = "checking" | Collection;

function VisitNotice({ problem, shop, retry, close }: {
  problem?: Problem; shop: string; retry: () => void; close: () => void;
}) {
  const far = problem?.error === "too_far";
  const precise = problem && ["location_denied", "location_too_rough", "bad_location"].includes(problem.error);
  const missing = problem?.error === "shop_not_found";
  const title = !problem ? "Checking your visit" : far ? "Get closer" : precise ? "Turn on Precise Location"
    : missing ? "Shop unavailable" : "Couldn’t collect your stamp";
  return <div className={styles.notice} role={problem ? "alert" : "status"}>
    <span className={styles.symbol}>
      {precise ? <IconLocationOff size={50} /> : far ? <LocationIcon size={52} /> : <StampIcon size={50} />}
    </span>
    <h2>{title}</h2>
    {!problem ? <p>We’ll check your location once to confirm your visit to {shop}.</p>
      : far ? <>
        <p>You’re <strong>{problem.distance_m?.toLocaleString("en-US")} m</strong> from {shop}.</p>
        <p>Come within {problem.need_within_m ?? 500} m of the shop to collect today’s stamp.</p>
      </> : precise ? <p>Allow location access for this site and turn on precise location for your browser, then try again.</p>
      : missing ? <p>This shop is no longer available for stamp collection.</p>
      : <p>Check your connection, then try again. You can only collect one stamp here per day.</p>}
    {problem && !missing && <button className={styles.primary} onClick={retry}>Try again</button>}
    <button onClick={close}>{problem ? "Back to shop" : "Cancel"}</button>
  </div>;
}

function Receipt({ result, owner, renew }: { result: Result; owner: string; renew: () => void }) {
  const { stamp, ask_questions, ask_found, already_collected } = result;
  const [show, setShow] = useState(() => already_collected || matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [choices, setChoices] = useState<Answers>({});
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [closed, setClosed] = useState("");
  const mounted = useRef(true);
  const imprint = useRef<HTMLDivElement>(null);
  const before = useRef<DOMRect | undefined>(undefined);
  const book = bookPage(stamp);
  const questions = show && ask_questions && !closed;

  useEffect(() => {
    mounted.current = true;
    const timer = window.setTimeout(() => {
      before.current = imprint.current?.getBoundingClientRect();
      setShow(true);
    }, 1450);
    return () => { mounted.current = false; window.clearTimeout(timer); };
  }, []);

  // Move the pressed seal into its smaller position as the questions appear.
  useLayoutEffect(() => {
    const node = imprint.current, start = before.current;
    if (!node || !start || !show || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const end = node.getBoundingClientRect();
    if (!end.width || !node.animate) return;
    const x = start.x - end.x + (start.width - end.width) / 2;
    const y = start.y - end.y + (start.height - end.height) / 2;
    node.animate([{ transform: `translate(${x}px,${y}px) scale(${start.width / end.width})` }, { transform: "none" }],
      { duration: 310, easing: "ease-out" });
  }, [show]);

  async function submit() {
    if (pending) return;
    setPending(true);
    const response = await answerStamp(owner, stamp, choices);
    if (!mounted.current) return;
    if (response.ok) {
      storeStamp(owner, response.stamp);
      window.location.assign(book);
      return;
    }
    setPending(false);
    if (response.error === "not_signed_in") return renew();
    if (response.error === "already_answered") setClosed("Your answers are already saved.");
    else if (response.error === "too_late") setClosed("The answer period has ended.");
    else if (response.error === "stamp_not_found") setClosed("This stamp is no longer available.");
    else setError("Couldn’t save your answers. Your stamp is safe.");
  }

  return <>
    <div className={styles.receipt} data-press={!show} data-small={!!questions}>
      <div className={styles.imprint} ref={imprint}>
        <StampSeal stamp={stamp} level={choices.p_like_level ?? stamp.like_level} />
      </div>
      <strong role="status"><IconCheck size={19} />
        {already_collected ? "You already have today’s stamp" : "Saved to your goshuin book"}
      </strong>
      <p>{stamp.design_snapshot.series === "shop" ? "Shop stamp" : "Community stamp"}</p>
      {closed && <p role="status">{closed}</p>}
      {show && !questions && <a className={styles.primary} href={book}>View in book</a>}
    </div>
    {questions && <StampQuestions choices={choices} foundItem={ask_found ? stamp.find_item : null}
      update={setChoices} skip={() => window.location.assign(book)} submit={submit}
      pending={pending} error={error} />}
  </>;
}

function StampDialog({ state, shop, owner, retry, close, renew }: {
  state: Request; shop: string; owner: string; retry: () => void; close: () => void; renew: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const saved = state !== "checking" && state.ok ? state : null;
  return createPortal(<dialog ref={ref} className={styles.dialog} aria-labelledby="stamp-title"
    onCancel={close} onKeyDown={e => e.stopPropagation()}>
    <div className={styles.screen}>
      <header>
        <button aria-label="Close stamp" onClick={close}><IconX size={20} /></button>
        <h1 id="stamp-title">{saved ? saved.already_collected ? "Today’s stamp" : "Stamp collected" : "Collect stamp"}</h1>
        {saved && <a href={bookPage(saved.stamp)}><BookIcon size={18} />Book</a>}
      </header>
      {saved ? <Receipt result={saved} owner={owner} renew={renew} /> :
        <VisitNotice shop={shop} problem={state !== "checking" && !state.ok ? state : undefined}
          retry={retry} close={close} />}
    </div>
  </dialog>, document.body);
}

export function CollectStamp({ shop, owner, signIn }: {
  shop: { id: string; name: string }; owner?: string; signIn: (renew?: boolean) => void;
}) {
  const [state, setState] = useState<Request | null>(null);
  const request = useRef<AbortController | null>(null);
  useEffect(() => {
    const cancel = () => request.current?.abort();
    window.addEventListener("pagehide", cancel);
    return () => { cancel(); window.removeEventListener("pagehide", cancel); };
  }, []);

  function close() {
    request.current?.abort();
    setState(null);
  }
  function renew() {
    close();
    signIn(true);
  }
  async function collect() {
    if (!owner) return signIn();
    if (state === "checking") return;
    const controller = new AbortController();
    request.current = controller;
    setState("checking");
    const result = await collectStamp(owner, shop.id, controller.signal);
    if (controller.signal.aborted) return;
    if (result.ok) {
      storeStamp(owner, result.stamp);
      window.dispatchEvent(new Event("stamp-collected"));
    }
    else if (result.error === "not_signed_in") return renew();
    setState(result);
  }

  return <>
    <button className="collect-action" aria-haspopup="dialog" onClick={collect}>
      <StampIcon size={20} />Collect stamp
    </button>
    {state && owner && <StampDialog state={state} shop={shop.name} owner={owner}
      close={close} retry={collect} renew={renew} />}
  </>;
}
