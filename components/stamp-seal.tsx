import { useId, useState } from "react";
import { getSupabase } from "../lib/supabase";
import { motifSet } from "../lib/stamp-motifs";
import { visitDay, type Stamp } from "../lib/stamps";
import styles from "./stamp-seal.module.css";

function nameLines(name: string) {
  const chars = Array.from(name.trim());
  if (chars.length <= 17) return [name];
  const middle = Math.ceil(chars.length / 2);
  const split = chars.reduce((best, ch, i) =>
    ch === " " && Math.abs(i - middle) < Math.abs(best - middle) ? i : best, 0);
  const at = Math.abs(split - middle) < middle / 2 ? split : middle;
  return [chars.slice(0, at).join("").trim(), chars.slice(at).join("").trim()];
}

export function StampSeal({ stamp, level = stamp.like_level }: { stamp: Stamp; level?: number | null }) {
  const uid = useId();
  const [unavailable, setUnavailable] = useState(false);
  const { seed, shop_name, category, motif_path, design_path, series } = stamp.design_snapshot;
  const day = visitDay(stamp.visit_date);
  const lines = nameLines(shop_name);
  const art = (series === "shop" && design_path) || motif_path;
  const custom = art && !unavailable && getSupabase()?.storage.from("stamp-art").getPublicUrl(art).data.publicUrl;
  const src = custom || motifSet[category]?.src || motifSet.other.src;
  const ink = level ? 0.72 + level * 0.056 : 0.91;
  const tilt = (seed % 101) / 10 - 5;
  return <svg className={styles.seal} viewBox="0 0 240 240" role="img"
    aria-label={`${shop_name} · 来店 Visited · ${day}${level === 5 ? " · Loved it" : ""}`}>
    <defs>
      <filter id={uid + "noise"} colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".62" numOctaves="3" seed={seed % 10007} />
        <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  4 0 0 0 -.75" />
      </filter>
      <mask id={uid + "ink"}>
        <rect width="240" height="240" fill="white" filter={`url(#${uid}noise)`} />
      </mask>
    </defs>
    <g fill="currentColor" textAnchor="middle" transform={`rotate(${tilt} 120 120)`}
      mask={`url(#${uid}ink)`} opacity={ink}>
      <g fill="none" stroke="currentColor">
        <circle cx="120" cy="120" r="114" strokeWidth="5" />
        <circle cx="120" cy="120" r="106" strokeWidth="2" />
        <path d="M57 154H183M57 181H183" strokeWidth="1.6" />
      </g>
      {lines.map((line, i) => {
        const length = Array.from(line).reduce((total, ch) => total + (ch.charCodeAt(0) > 255 ? 1 : .6), 0);
        const available = lines.length === 2 && !i ? 138 : 158;
        const font = lines.length === 2 ? 16 : 20;
        return <text key={i} x="120" y={lines.length === 2 ? 53 + 20 * i : 66}
          fontSize={font} textLength={length * font > available ? available : undefined}
          lengthAdjust="spacingAndGlyphs">{line}</text>;
      })}
      <g lang="ja" fontSize="28">
        <text x="55" y="122">来</text><text x="185" y="122">店</text>
      </g>
      <image href={src} x="83" y="76" width="74" height="74" onError={() => setUnavailable(true)} />
      <text className={styles.date} x="120" y="174">{day.toUpperCase()}</text>
      <text x="120" y="201" fontSize="15">Visited</text>
    </g>
    {level === 5 && <g transform="translate(211 203) rotate(12)">
      {Array.from({ length: 5 }, (_, i) =>
        <path key={i} d="M0 0Q-14-12-4-21L0-17 4-21Q14-12 0 0" fill="currentColor"
          stroke="var(--paper)" strokeWidth="1.4" transform={`rotate(${i * 72})`} />)}
      <circle r="3" fill="var(--paper)" />
    </g>}
  </svg>;
}
