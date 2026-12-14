import { useState, useSyncExternalStore, type ReactNode } from "react";
import { IconArrowRight, IconChevronLeft, IconMapPin } from "@tabler/icons-react";
import { CultureSpotIcon } from "./icons";
import { SampleSeal } from "./sample-seal";
import { Tea, Village } from "./welcome-art";
import "./welcome.css";

function Album() {
  return <div className="welcome-album" aria-hidden="true">
    <div><div /><span /><div /></div>
    <div><SampleSeal /></div>
  </div>;
}

const cards = [
  { Art: Village, title: "Explore Japan in New York",
    body: "Find Japanese shops, tea houses and events just around the corner." },
  { Art: Tea, title: "Find an item or a place",
    body: "Try “Uji matcha tin for a gift.” Edit the details to narrow your search." },
  { Art: Album, title: "Your goshuin book",
    body: "Visit a shop and tap Collect stamp. Each dated seal becomes a page in your private book." },
];

const key = "fj:welcome";
function subscribe(change: () => void) {
  window.addEventListener("storage", change);
  return () => window.removeEventListener("storage", change);
}
function seen() {
  try { return localStorage.getItem(key) === "done"; }
  catch { return false; }
}

function directVisit() {
  const params = new URLSearchParams(location.search);
  const hash = new URLSearchParams(location.hash.slice(1));
  return ["event", "shop", "nearby", "code"].some(key => params.get(key)) ||
    hash.has("access_token") || hash.has("error_description");
}

export function FirstUse({ children }: { children: (useLocation: boolean) => ReactNode }) {
  const [step, setStep] = useState(0);
  const [choice, setChoice] = useState<boolean>();
  const done = useSyncExternalStore(subscribe, seen, () => null);
  if (done === null) return null;
  // Preserve deep links and magic-link callbacks without prompting for location.
  if (done || choice !== undefined || directVisit()) return children(!!choice);

  function finish(location: boolean) {
    try { localStorage.setItem(key, "done"); } catch { /* Continue for this visit. */ }
    setChoice(location);
  }

  const { Art, title, body } = cards[step];
  const last = step === cards.length - 1;
  return <main className="welcome">
    <header>
      <span><i><CultureSpotIcon size={21} /></i>Finding Japan in NYC</span>
      <button onClick={() => finish(false)}>Skip</button>
    </header>
    <div className="welcome-figure"><Art /></div>
    <div className="welcome-copy" aria-live="polite">
      <div className="steps" role="img" aria-label={`Step ${step + 1} of 3`}>
        {cards.map((card, i) => <i key={card.title} data-active={step === i} />)}
      </div>
      <h1>{title}</h1>
      <p>{body}</p>
      {last && <div className="primer"><IconMapPin />
        <span>Use location for places nearby while the app is open and to collect stamps on your visits.</span>
      </div>}
    </div>
    <footer>
      {step > 0 && <button aria-label="Previous card" onClick={() => setStep(step - 1)}><IconChevronLeft /></button>}
      <button onClick={() => last ? finish(true) : setStep(step + 1)}>
        {last ? "Use my location" : "Next"}<IconArrowRight />
      </button>
    </footer>
  </main>;
}
