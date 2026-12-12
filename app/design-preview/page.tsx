import { MapHome } from "./map-home";

const directions = { A: "Washi & Sumi", B: "Modern Tokyo" } as const;

// A direct link such as ?direction=A&state=empty shows only the phone canvas.
export default async function DesignPreview({
  searchParams,
}: {
  searchParams: Promise<{ direction?: string; state?: string }>;
}) {
  const { direction, state } = await searchParams;
  if (direction === "A" || direction === "B") {
    return <main className="single"><MapHome direction={direction} empty={state === "empty"} /></main>;
  }

  return (
    <main className="comparison">
      <h1 className="sr-only">Finding Japan in NYC · S1 directions</h1>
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
