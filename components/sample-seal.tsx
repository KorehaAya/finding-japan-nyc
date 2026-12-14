import Image from "next/image";
import { motifSet } from "../lib/stamp-motifs";
import styles from "./sample-seal.module.css";

export function SampleSeal() {
  return <div className={styles.seal} role="img" aria-label="Sample stamp · Kumo Tea House · Mar 27, 2026">
    <div>
      <b>Kumo Tea House</b>
      <span lang="ja">来<Image src={motifSet.cafe_tea} alt="" width={64} height={64} unoptimized />店</span>
      <time dateTime="2026-03-27">Mar 27, 2026</time>
      <small>Visited</small>
    </div>
    <Image src={motifSet.other} width={36} height={36} alt="" unoptimized />
  </div>;
}
