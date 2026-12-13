// Both states share a 44px square. Events stay centered, shop tips stay at (22, 39).
export function pin(kind, glyph, selected, { ink, paper, seal, white, indigo }) {
  if (kind === "event") {
    const circle = (r, color) => `<circle cx="22" cy="22" r="${r}" fill="${color}"/>`;
    return [
      selected ? circle(21.5, indigo) : circle(18, ink),
      circle(selected ? 18.5 : 16.5, white),
      circle(selected ? 16.5 : 15, seal),
      glyph(22, 22, selected ? 24 : 22, white),
    ].join("");
  }

  // Two-tone edges preserve the silhouette on dark labels and light streets.
  const path = selected
    ? "M22 39C19 36 7.5 27 7.5 18a14.5 14.5 0 1 1 29 0C36.5 27 25 36 22 39Z"
    : "M22 39C19 35 9.5 27 9.5 18a12.5 12.5 0 1 1 25 0C34.5 27 25 35 22 39Z";
  const layer = (color, width) =>
    `<path d="${path}" fill="${ink}" stroke="${color}" stroke-width="${width}" stroke-linejoin="round"/>`;
  return [
    selected ? layer(indigo, 7) : "",
    layer(paper, selected ? 3.5 : 3),
    layer("none", 0),
    glyph(22, 18.5, selected ? 20 : 18, paper),
  ].join("");
}
