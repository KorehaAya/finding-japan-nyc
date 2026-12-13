import { type ReactNode } from "react";
import { Specimens } from "./specimens";
import { Book, StampScreen } from "./goshuin";
import { Results, ShopPage } from "./discovery";
import { shops } from "./sample";
const scenes = ["results", "shops", "stamps", "book", "kit"] as const;
type Scene = typeof scenes[number];

export function isScene(s?: string): s is Scene {
  return scenes.some(item => item === s);
}

function Canvas({ title, children }: { title: string; children: ReactNode }) {
  return <section className="proof" aria-label={title}><h2>{title}</h2>{children}</section>;
}

export function PreviewScreens({ scene }: { scene: Scene }) {
  if (scene === "kit") return <Specimens />;
  return <main className="proofs" data-direction="A">
    {scene === "results" && <>
      <Canvas title="S5 · Search results"><Results /></Canvas>
      <Canvas title="S5 · Two shops selected"><Results preselected /></Canvas>
    </>}
    {scene === "shops" && <>
      <Canvas title="S3 · Claimed shop"><ShopPage shop={shops[0]} /></Canvas>
      <Canvas title="S3 · Unclaimed shop"><ShopPage shop={shops[1]} /></Canvas>
    </>}
    {scene === "stamps" && <>
      <Canvas title="S8 · Browse visit"><StampScreen find={false} /></Canvas>
      <Canvas title="S8 · Find visit"><StampScreen find /></Canvas>
    </>}
    {scene === "book" && <>
      <Canvas title="Goshuin book · Latest visit"><Book /></Canvas>
      <Canvas title="Goshuin book · Previous visit"><Book initial={1} /></Canvas>
    </>}
  </main>;
}
