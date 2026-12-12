// Fictional preview records for Saturday, March 27, 2027. No live stock or location.
// Coordinates are sample points in Midtown for the directions handoff.
export const shops = [
  {
    name: "Kumo Tea House", lat: 40.7528, lng: -73.9792, miles: "0.3", source: "Visitor report", age: "3 days",
    freshness: "Recent", claimed: true, closes: "7 PM", visits: 42, tradition: 24,
    reasons: ["Stone-ground matcha", "Tea tastings"],
    event: "Whisking workshop", time: "Mar 28 · 2 PM", motif: "cafe_tea",
  },
  {
    name: "Aoi Tea Room", lat: 40.7543, lng: -73.9839, miles: "0.6", source: "Official", age: "5 weeks",
    freshness: "May have changed", claimed: false, closes: "6 PM", visits: 28, tradition: 61,
    reasons: ["Seasonal wagashi", "Tea flights"],
    event: "Spring tea pairing", time: "Apr 3 · 3 PM", motif: "bakery_sweets",
  },
  {
    name: "Haru Market", lat: 40.7514, lng: -73.9771, miles: "0.9", source: "Shop confirmed", age: "4 months",
    freshness: "Old lead", claimed: true, closes: "8 PM", visits: 63, tradition: 48,
    reasons: ["Gift wrapping", "Regional teas"],
    event: "Tea market", time: "Apr 4 · 1 PM", motif: "grocery",
  },
] as const;
export type Shop = typeof shops[number];

export const entries = [
  { shop: shops[0], date: "Mar 27, 2027", level: "Loved it", tradition: "Traditional", found: "Yes" },
  { shop: shops[1], date: "Mar 20, 2027", level: "Liked it", tradition: "Modern / fusion", found: null },
  { shop: shops[2], date: "Mar 13, 2027", level: "Liked it", tradition: "A mix of both", found: null },
] as const;
export const tags = ["Uji", "Tin", "Gift"];
