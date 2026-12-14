"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { IconArrowLeft, IconArrowRight, IconCheck, IconChevronDown, IconChevronUp, IconLock } from "@tabler/icons-react";
import { useAccount } from "../../components/account";
import { BookIcon, LocationIcon, StampIcon } from "../../components/icons";
import { SampleSeal } from "../../components/sample-seal";
import { StampSeal } from "../../components/stamp-seal";
import { cachedPages, offlineOwner, storePages } from "../../lib/book-cache";
import { loadBook } from "../../lib/stamp-api";
import { foundLabels, likes, statusLabels, traditions, visitDay, type Stamp } from "../../lib/stamps";
import styles from "./book.module.css";

function connectivity(notify: () => void) {
  window.addEventListener("online", notify);
  window.addEventListener("offline", notify);
  return () => {
    window.removeEventListener("online", notify);
    window.removeEventListener("offline", notify);
  };
}

function VisitAnswers({ stamp, online }: { stamp: Stamp; online: boolean }) {
  const { open_status, like_level, tradition_vote, found } = stamp;
  return <div className={styles.answers}>
    {open_status && <p>Shop status <b>{statusLabels[open_status]}</b></p>}
    {like_level && <p>My rating <b><IconLock size={14} />{likes[like_level - 1]}</b></p>}
    {tradition_vote && <p>Tradition <b>{traditions[tradition_vote - 1]}</b></p>}
    {found && <p><span>Found {stamp.find_item}?</span><b>{foundLabels[found]}</b></p>}
    {!open_status && !like_level && !tradition_vote && !found && <p>No answers saved for this visit.</p>}
    {online && <a href={`/?shop=${encodeURIComponent(stamp.shop_id)}`}>View shop <IconArrowRight size={16} /></a>}
  </div>;
}

function Leaves({ pages, online }: { pages: Stamp[]; online: boolean }) {
  const [selected, select] = useState(() => location.hash.slice(1));
  const [expanded, expand] = useState(false);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const index = Math.max(0, pages.findIndex(page => page.id === selected));
  const stamp = pages[index];
  const { shop_name, series } = stamp.design_snapshot;
  const date = visitDay(stamp.visit_date);

  function turn(to: number) {
    if (!pages[to]) return;
    select(pages[to].id);
    expand(false);
    history.replaceState(history.state, "", "#" + encodeURIComponent(pages[to].id));
  }

  return <div className={styles.reader}
    onKeyDown={event => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        turn(index + (event.key === "ArrowLeft" ? -1 : 1));
      }
    }}>
    <div className={styles.meta}>
      <span>{pages.length} {pages.length === 1 ? "stamp" : "stamps"}</span>
      <span>{date}</span>
    </div>
    <div className={styles.accordion}
      onPointerDown={e => {
        swiped.current = false;
        if (!e.isPrimary || e.button !== 0) return;
        pointer.current = { x: e.clientX, y: e.clientY };
        (e.target as Element).setPointerCapture(e.pointerId);
      }}
      onPointerCancel={() => { pointer.current = null; }}
      onPointerUp={e => {
        if (!pointer.current || !e.isPrimary) return;
        const dx = e.clientX - pointer.current.x;
        const dy = e.clientY - pointer.current.y;
        pointer.current = null;
        if (Math.abs(dx) > Math.max(36, Math.abs(dy))) {
          swiped.current = true;
          turn(index - Math.sign(dx));
        }
      }}
      onClickCapture={event => {
        if (swiped.current && event.detail > 0) {
          event.preventDefault();
          event.stopPropagation();
          swiped.current = false;
        }
      }}>
      <article className={styles.leaf} key={stamp.id}>
        <button aria-expanded={expanded} onClick={() => expand(!expanded)}
          aria-label={`${expanded ? "Hide" : "View"} ${shop_name} and your answers`}>
          <span className={styles.folio}>New York City</span>
          <StampSeal stamp={stamp} />
          <span>{series === "shop" ? "Shop stamp" : "Community stamp"}</span>
          <strong>{shop_name}</strong>
          <time dateTime={stamp.visit_date}>{date}</time>
          {pages.length === 1 && !expanded && <span className={styles.saved}><IconCheck size={18} />Stamp saved</span>}
          <span className={styles.link}>
            {expanded ? <>Hide my answers <IconChevronUp size={17} /></> : <>View my answers <IconChevronDown size={17} /></>}
          </span>
        </button>
        {expanded && <VisitAnswers stamp={stamp} online={online} />}
      </article>
    </div>
    {pages.length === 1 ? <Link className={styles.start} href="/">Back to map <IconArrowRight size={20} /></Link> :
    <nav className={styles.paging} aria-label="Turn pages">
      <button aria-label="Newer stamp" disabled={!index} onClick={() => turn(index - 1)}><IconArrowLeft size={19} /></button>
      <span aria-live="polite">{index + 1} of {pages.length}</span>
      <button aria-label="Older stamp" disabled={index === pages.length - 1} onClick={() => turn(index + 1)}><IconArrowRight size={19} /></button>
    </nav>}
    <p className={styles.hint}>{pages.length === 1 ? "Tap the page to see your visit" : "Swipe to turn the page"}</p>
  </div>;
}

function FirstPage({ signIn }: { signIn?: () => void }) {
  return <div className={styles.reader}>
    <div className={styles.meta}>
      <span>{signIn ? "Sample page" : "0 stamps"}</span><span>New York City</span>
    </div>
    <div className={styles.accordion}>
      <article className={`${styles.leaf} ${styles.first}`}>
        {signIn ? <>
          <span className={styles.folio}>Sample stamp</span>
          <SampleSeal />
          <h2>Kumo Tea House</h2>
          <p>Collect a seal at each shop you visit. Only you can see your book.</p>
        </> : <>
          <div className={styles.blank}><StampIcon size={54} /></div>
          <h2>Your first stamp</h2>
          <ol>
            <li><LocationIcon size={22} /><span>Visit a shop on the map.</span></li>
            <li><StampIcon size={22} /><span>Within 500 m, open its page and tap <b>Collect stamp</b>.</span></li>
          </ol>
          <p>A dated seal will appear here.</p>
        </>}
      </article>
    </div>
    {signIn ? <button className={styles.start} onClick={signIn}>Sign in to start your book <IconArrowRight size={20} /></button>
      : <Link className={styles.start} href="/">Find a place nearby <IconArrowRight size={20} /></Link>}
    <p className={styles.hint}>{signIn ? "Sample data" : "One stamp per shop, per day"}</p>
  </div>;
}

function MyPages({ owner, online }: { owner: string; online: boolean }) {
  const [pages, setPages] = useState(() => cachedPages(owner));
  const [status, setStatus] = useState<"loading" | "ready" | "failed" | "full">("loading");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (!online) return;
    const request = new AbortController();
    loadBook(owner, request.signal).then(rows => {
      if (request.signal.aborted) return;
      setPages(rows);
      setStatus(storePages(owner, rows) ? "ready" : "full");
    }).catch(() => {
      if (!request.signal.aborted) setStatus("failed");
    });
    return () => request.abort();
  }, [owner, online, attempt]);

  return <>
    {!online ? <p className={styles.message} role="status">Offline · Pages saved on this device</p>
      : status === "failed" ? <p className={styles.message} role="alert">
        Couldn’t sync your book.
        <button onClick={() => { setStatus("loading"); retry(n => n + 1); }}>Try again</button>
      </p>
      : status === "full" && <p className={styles.message}>Device storage unavailable. Pages are saved online.</p>}
    {pages.length ? <Leaves pages={pages} online={online} />
      : online && (status === "ready" || status === "full") ? <FirstPage />
      : <div className={styles.empty}>
        <StampIcon size={56} />
        <h2>{!online ? "No pages on this device" : status === "loading" ? "Opening your book…"
          : "Your book is unavailable"}</h2>
        {!online && <p>Reconnect to download your stamps.</p>}
      </div>}
  </>;
}

export function PrivateBook() {
  const { ready, userId, panel, promptBook } = useAccount();
  const online = useSyncExternalStore(connectivity, () => navigator.onLine, () => true);
  const owner = online ? userId : offlineOwner();

  return <main className={styles.book}>
    <header>
      <Link href="/" prefetch={false} aria-label="Back to map"><IconArrowLeft size={19} /></Link>
      <h1>Goshuin book</h1>
      <span><IconLock size={15} />Private</span>
    </header>
    {owner ? <MyPages owner={owner} key={owner} online={online} />
      : !ready && online ? <div role="status" className={styles.empty}>Opening your book…</div>
      : online && !panel ? <FirstPage signIn={promptBook} />
      : <div className={styles.login}>
        <BookIcon size={48} />
        {online ? panel
          : <p>Go online and sign in to open your private book.</p>}
      </div>}
  </main>;
}
