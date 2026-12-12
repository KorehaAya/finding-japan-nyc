"use client";

import { useRef, useState } from "react";
import { IconArrowLeft, IconArrowRight, IconBook2, IconCheck, IconChevronDown, IconChevronUp, IconLock } from "@tabler/icons-react";
import { Action, Back, Phone, Seal } from "./controls";
import { StatusBar } from "./map-home";
import { entries, shops } from "./sample";

export function Question({ title, options, scale = false, selected, pick }: {
  title: string; options: string[]; scale?: boolean; selected?: string; pick?: (choice?: string) => void;
}) {
  const [sample, setSample] = useState<string>();
  const value = pick ? selected : sample;
  return <section className="question" aria-label={title}>
    <h4>{title}</h4>
    <div className={scale ? "scale" : "options"} role="group" aria-label={title}>
      {options.map(answer => <button key={answer} aria-label={scale ? title + " " + answer : answer}
        aria-pressed={answer === value}
        onClick={() => (pick ?? setSample)(answer === value ? undefined : answer)}>{scale ? <span /> : answer}</button>)}
    </div>
    {scale && <div className="scale-ends"><span>{options[0]}</span><span>{options[options.length - 1]}</span></div>}
  </section>;
}

type Visit = { open?: string; level?: string; tradition?: string; found?: string };
const statusOptions = ["Open", "Closed", "Moved"];
const foundOptions = ["Yes", "No", "Just browsing"];
const likes = ["Meh", "A little", "It was fine", "Liked it", "Loved it"];
const traditions = ["Traditional", "Mostly traditional", "A mix of both", "Mostly modern", "Modern / fusion"];

export function StampScreen({ find }: { find: boolean }) {
  const [visit, setVisit] = useState<Visit>({});
  const set = (key: keyof Visit) => (answer?: string) => setVisit(v => ({ ...v, [key]: answer }));
  const [book, setBook] = useState(false);
  if (book) return <Book visit={visit} onBack={() => setBook(false)} />;
  return <Phone label={find ? "S8 · Find" : "S8 · Browse"}>
    <Status title="Stamp collected" book={() => setBook(true)} />
    <div className="stamp-result">
      <Seal shop={shops[0]} date={entries[0].date} favorite={visit.level === "Loved it"} />
      <p className="collected"><IconCheck />Saved to your goshuin book</p>
      <p className="fine">Community stamp · Sample data</p>
    </div>
    <section className="paper-panel questions" aria-label="Optional questions">
      <div className="handle" />
      <div className="heading"><h3>How was your visit?</h3><button className="text-link" onClick={() => { setVisit({}); setBook(true); }}>Skip all</button></div>
      <p className="fine">Answer any you like. Your stamp is already saved.</p>
      <Question title="Open today?" options={statusOptions} selected={visit.open} pick={set("open")} />
      <Question title="How much did you like it?" options={likes} scale selected={visit.level} pick={set("level")} />
      <Question title="How Japanese does it feel?" options={traditions} scale selected={visit.tradition} pick={set("tradition")} />
      {find && <Question title="Found the Uji matcha tin?" options={foundOptions} selected={visit.found} pick={set("found")} />}
      <Action onClick={() => setBook(true)}>Done</Action>
      <div className="home" />
    </section>
  </Phone>;
}


function Status({ title, book }: { title: string; book?: () => void }) {
  return <>
    <StatusBar />
    <header className="stamp-title"><h3>{title}</h3>
      {book && <button className="text-link" aria-label="View book" onClick={book}><IconBook2 />Book</button>}
    </header>
  </>;
}

export function Book({ initial = 0, visit, onBack }: { initial?: number; visit?: Visit; onBack?: () => void }) {
  const [index, setIndex] = useState(initial);
  const [open, setOpen] = useState(initial !== 0);
  const touch = useRef({ x: 0, y: 0 });
  const entry = entries[index];
  const answers = index === 0 && visit ? visit :
    { open: "Open", level: entry.level, tradition: entry.tradition, found: entry.found };
  function turn(to: number) {
    if (to >= 0 && to < entries.length) { setIndex(to); setOpen(false); }
  }
  return <Phone label={initial ? "Book · Visit answers" : "Book · Collected stamps"}>
    <div className="book">
      <StatusBar />
      <div className="book-header">
        {onBack ? <button className="round-control" aria-label="Back" onClick={onBack}><IconArrowLeft /></button> : <Back />}
        <h3>Goshuin book</h3><span className="private"><IconLock />Private</span>
      </div>
      <div className="book-meta"><span>3 stamps · March 2027</span><span>Sample data</span></div>
      <div className="accordion">
        <button className="leaf" onClick={() => setOpen(!open)} aria-expanded={open}
          aria-label={`View ${entry.shop.name} and your answers`}
          onTouchStart={e => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
          onTouchEnd={e => {
            const dx = e.changedTouches[0].clientX - touch.current.x;
            const dy = e.changedTouches[0].clientY - touch.current.y;
            if (Math.abs(dx) > Math.max(36, Math.abs(dy))) turn(index - Math.sign(dx));
          }}>
          <span className="folio">MIDTOWN · NYC</span>
          <Seal shop={entry.shop} date={entry.date} favorite={answers.level === "Loved it"} />
          <span className="fine">Community stamp</span>
          <strong>{entry.shop.name}</strong>
          <span className="visit-date">{entry.date}</span>
          <span className="view-answers">{open ? "Hide my answers" : "View my answers"}{open ? <IconChevronUp /> : <IconChevronDown />}</span>
          {open && <span className="answers">
            {answers.open && <span>Shop status <b>{answers.open}</b></span>}
            {answers.level && <span>My rating <b><IconLock />{answers.level}</b></span>}
            {answers.tradition && <span>Tradition <b>{answers.tradition}</b></span>}
            {!Object.values(answers).some(Boolean) && <span>No answers saved for this visit.</span>}
            {answers.found && <span>Found the tin <b>{answers.found}</b></span>}
          </span>}
        </button>
      </div>
      <div className="paging">
        <button className="round-control" disabled={index === 0} aria-label="Newer stamp" onClick={() => turn(index - 1)}><IconArrowLeft /></button>
        <span>{index + 1} of {entries.length}</span>
        <button className="round-control" disabled={index === entries.length - 1} aria-label="Older stamp" onClick={() => turn(index + 1)}><IconArrowRight /></button>
      </div>
      <p className="fine">Swipe to turn the page</p>
      <div className="home" />
    </div>
  </Phone>;
}
