import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import sharp from "sharp";

const css = await readFile("app/design-preview/tokens.css", "utf8");
function token(name) {
  const value = css.match(new RegExp(`--${name}:\\s*(#[a-f0-9]+);`, "i"))?.[1];
  assert(value, `Missing color token --${name}`);
  return value;
}
export const palette = {
  paper: token("paper"), ink: token("ink"), white: token("on-accent"),
  seal: token("color-seal"), indigo: token("color-indigo"),
};

function linear(channel) {
  const s = channel / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}
function luminance(r, g, b) {
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}
function light(hex) {
  const rgb = hex.length === 4 ? hex.slice(1).replace(/./g, "$&$&") : hex.slice(1);
  return luminance(...Buffer.from(rgb, "hex"));
}
function ratio(a, b) {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export async function checkContrast() {
  const { ink, paper, white, seal, indigo } = palette;
  // OpenFreeMap Liberty fills. Park is composited at 70% on the background.
  const fills = ["#f8f4f0", "#e2ecd4", "#9ebdff", "#ffffff", "#ffeeaa", "#ffcc88", "#dcd9d6"];
  function test(label, foregrounds, backgrounds) {
    const ratios = foregrounds.flatMap(fg => backgrounds.map(bg => ratio(light(fg), light(bg))));
    const min = Math.min(...ratios);
    assert(min >= 3, `${label}: ${min} falls below 3:1`);
    console.log(`${label}: minimum ${min.toFixed(2)}:1`);
  }
  test("Event glyph / circle", [white], [seal]);
  test("Shop glyph / pin", [paper], [ink]);
  test("Dark rim / light keyline", [ink, indigo], [white, paper]);
  test("Dark silhouette / Liberty fills", [ink, indigo], fills);

  // On a detailed map one of the two adjacent contours must stay distinct.
  const pixels = await sharp("app/design-preview/washi.webp").removeAlpha().raw().toBuffer();
  const edges = [[ink, white], [ink, paper], [indigo, white], [indigo, paper]].map(pair => pair.map(light));
  let min = Infinity;
  for (let i = 0; i < pixels.length; i += 3) {
    const bg = luminance(pixels[i], pixels[i + 1], pixels[i + 2]);
    for (const [dark, pale] of edges) {
      min = Math.min(min, Math.max(ratio(dark, bg), ratio(pale, bg)));
    }
  }
  assert(min >= 3, `Washi edge contrast: ${min}`);
  console.log(`Washi map, stronger of two edges: minimum ${min.toFixed(2)}:1`);
}
