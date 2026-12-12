import { PreviewScreens, isScene } from "./screens";
import { MapHome } from "./map-home";

const directions = { A: "Washi & Sumi", B: "Modern Tokyo" } as const;

// A direct link such as ?direction=A&state=empty shows only the phone canvas.
export default async function DesignPreview({
  searchParams,
}: {
  searchParams: Promise<{ direction?: string; state?: string; screen?: string }>;
}) {
  const { direction, state, screen } = await searchParams;
  if (isScene(screen)) return <PreviewScreens scene={screen} />;
  if (direction === "A" || direction === "B") {
    return <main className="single"><MapHome direction={direction} empty={state === "empty"} /></main>;
  }

  return (
    <main className="comparison">
      <nav className="preview-nav" aria-label="Design previews">
        <strong>Finding Japan in NYC</strong>
        <a href="?screen=results">S5 · Results</a>
        <a href="?screen=shops">S3 · Shops</a>
        <a href="?screen=stamps">S8 · Stamps</a>
        <a href="?screen=book">Goshuin book</a>
        <a href="?screen=kit">Components</a>
      </nav>
      {([false, true] as const).map(empty => (
        <section key={String(empty)} className="pair" aria-label={empty ? "No nearby events" : "Nearby events"}>
          {(["A", "B"] as const).map(key => (
            <div key={key} className="option" data-direction={key}>
              <h2>
                <span className="index">{key}</span>
                {directions[key]}
                <span className="state">{empty ? "Empty state" : "Map home"}</span>
              </h2>
              <MapHome direction={key} empty={empty} />
            </div>
          ))}
        </section>
      ))}
    </main>
  );
}
