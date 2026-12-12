import Link from "next/link";
import { IconArrowLeft } from "@tabler/icons-react";

export const metadata = { title: "About · Finding Japan in NYC" };

export default function About() {
  return <main className="min-h-dvh bg-surface bg-[image:var(--fiber)] px-5 py-10 font-sans text-copy">
    <article className="mx-auto grid max-w-md gap-5">
      <Link href="/" className="flex min-h-11 items-center gap-2 font-semibold text-secondary">
        <IconArrowLeft size={20} />Back to map
      </Link>
      <h1 className="font-display text-place font-bold">Finding Japan in NYC</h1>
      <p>Explore Japanese events, cafés, shops and cultural spaces around New York City.
        You can browse without signing in or sharing your location.</p>
      <h2 className="font-display text-panel font-bold">Map and place data</h2>
      <p>© <a className="underline" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>
        {" · "}<a className="underline" href="https://openfreemap.org/">OpenFreeMap</a></p>
      <p>Contains data from <a className="underline" href="https://docs.overturemaps.org/attribution/">Overture Maps</a>
        {" and "}<a className="underline" href="https://opensource.foursquare.com/places/">Foursquare OS Places</a>.</p>
    </article>
  </main>;
}
