import { useRef } from "react";
import { IconLock } from "@tabler/icons-react";
import { foundLabels, likes, statusLabels, traditions, type Answers } from "../lib/stamps";
import styles from "./stamp.module.css";

function Options<T extends string>({ title, labels, value, pick }: {
  title: string; labels: Record<T, string>; value?: T; pick: (choice?: T) => void;
}) {
  return <fieldset>
    <legend>{title}</legend>
    <div className={styles.options}>
      {(Object.keys(labels) as T[]).map(key => <button type="button" key={key}
        aria-pressed={value === key} onClick={() => pick(value === key ? undefined : key)}>
        {labels[key]}
      </button>)}
    </div>
  </fieldset>;
}

function Scale({ title, labels, value, pick, personal }: {
  title: string; labels: string[]; value?: number; pick: (level?: number) => void; personal?: boolean;
}) {
  const drag = useRef<{ start: number; moved: boolean } | null>(null);
  function at(track: HTMLDivElement, x: number) {
    const rect = track.getBoundingClientRect();
    return Math.max(1, Math.min(5, 1 + Math.round(4 * (x - rect.left - 22) / (rect.width - 44))));
  }
  return <div className={styles.scale}>
    <div className={styles.line}>
      <span>{title}</span>
      {personal && <small><IconLock size={14} />Private</small>}
    </div>
    <div role="slider" aria-label={title} tabIndex={0} aria-valuenow={value ?? 0}
      aria-valuetext={value ? labels[value - 1] : "Skipped"} aria-valuemin={0} aria-valuemax={5}
      className={styles.track}
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { start: event.clientX, moved: false };
      }}
      onPointerMove={event => {
        if (!drag.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
        if (Math.abs(event.clientX - drag.current.start) > 6) drag.current.moved = true;
        if (drag.current.moved) pick(at(event.currentTarget, event.clientX));
      }}
      onPointerUp={event => {
        if (!drag.current || !event.isPrimary) return;
        const next = at(event.currentTarget, event.clientX);
        pick(!drag.current.moved && value === next ? undefined : next);
        drag.current = null;
      }}
      onPointerCancel={() => { drag.current = null; }}
      onKeyDown={event => {
        const n = value ?? 0;
        const keys: Record<string, number> = {
          ArrowRight: n + 1, ArrowUp: n + 1, ArrowLeft: n - 1, ArrowDown: n - 1,
          Home: 1, End: 5, Delete: 0, Backspace: 0,
        };
        if (!Object.hasOwn(keys, event.key)) return;
        event.preventDefault();
        pick(Math.max(0, Math.min(5, keys[event.key])) || undefined);
      }}>
      {labels.map((label, i) => <span aria-hidden="true" title={label} key={label} data-picked={i + 1 === value} />)}
    </div>
    <div className={styles.ends}>
      <span>{labels[0]}</span>
      {value && value > 1 && value < 5 && <b>{labels[value - 1]}</b>}
      <span>{labels[4]}</span>
    </div>
  </div>;
}

export function StampQuestions({ foundItem, choices, update, skip, submit, pending, error }: {
  foundItem?: string | null; choices: Answers; update: (next: Answers) => void;
  skip: () => void; submit: () => void; pending: boolean; error?: string;
}) {
  return <section className={styles.questions} aria-label="Optional questions">
    <div className={styles.line}>
      <h2>How was your visit?</h2>
      <button disabled={pending} onClick={skip}>Skip all</button>
    </div>
    <p>Answer any you like. Your stamp is already saved.</p>
    <div inert={pending} className={styles.fields}>
      <Options title="Open today?" labels={statusLabels} value={choices.p_open_status}
        pick={p_open_status => update({ ...choices, p_open_status })} />
      <Scale title="How much did you like it?" labels={likes} value={choices.p_like_level} personal
        pick={p_like_level => update({ ...choices, p_like_level })} />
      <Scale title="How Japanese does it feel?" labels={traditions} value={choices.p_tradition_vote}
        pick={p_tradition_vote => update({ ...choices, p_tradition_vote })} />
      {foundItem && <Options title={`Found ${foundItem}?`} labels={foundLabels} value={choices.p_found}
        pick={p_found => update({ ...choices, p_found })} />}
    </div>
    {error && <p role="alert">{error}</p>}
    <button className={styles.primary} disabled={pending} onClick={submit}>
      {pending ? "Saving…" : error ? "Try again" : "Done"}
    </button>
  </section>;
}
