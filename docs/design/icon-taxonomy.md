# Washi & Sumi icon guide

[Open the icon library](http://localhost:3000/design-preview/icons) with `npm run dev`. Each original drawing uses a 24 × 24 viewBox, 1.75-unit strokes, round caps and joins, and `currentColor`. The tiny drawings echo the [stamp motifs](assets/) without the texture of a full-size impression. All examples below are fictional.

## Shops
<!-- shop -->

Choose the main reason to visit. These ten keys match `shop_category`. A specialist bookshop that also carries figures still belongs under Books & manga.

| Key | English | 中文 | What it covers | Example event |
| --- | --- | --- | --- | --- |
| `grocery` | Grocery | 食品杂货 | Grocers and specialty pantry shops | Regional miso tasting |
| `stationery` | Stationery | 文具 | Paper, ink, pens and art supplies | Fountain pen ink mixing |
| `books_manga` | Books & manga | 书籍与漫画 | Bookshops and manga sellers | Manga artist signing |
| `anime_games` | Anime & games | 动漫与游戏 | Animation goods, games, figures and collectibles | Retro game night |
| `home_goods` | Home goods | 家居用品 | Tableware, textiles, furnishings and everyday objects | Ceramic bowl pop-up |
| `japanese_brand` | Japanese brand | 日本品牌 | Dedicated Japanese label stores, including fashion | Spring collection preview |
| `bakery_sweets` | Bakery & sweets | 烘焙与甜点 | Bakeries, wagashi and confectionery shops | Nerikiri workshop |
| `cafe_tea` | Café & tea | 咖啡与茶 | Cafés, tea houses, matcha counters and tea sellers | First-flush sencha flight |
| `culture_spot` | Cultural spot | 文化场所 | Galleries, gardens, cultural centers and places of worship | Garden photography show |
| `other` | Other | 其他 | In-scope destinations outside the categories above | Record shop listening party |

The upright torii follows the cultural stamp motif. It is a category cue and does not identify a venue as a shrine. The plum blossom is a neutral fallback for `other`.

## Events
<!-- event -->

Use the main activity. A workshop makes an object, a class teaches a skill, and a talk centers on a speaker. Prefer the specific activity when a festival lists individual sessions. Use Family when the shared family experience is the draw. These are frontend keys. Claude will map them to the database separately. The existing `events.icon` enum is unchanged.

| Key | English | 中文 | What it covers | Example event |
| --- | --- | --- | --- | --- |
| `tea_ceremony` | Tea ceremony | 茶道 | Hosted tea gatherings, rituals and demonstrations | Spring tea gathering |
| `workshop` | Workshop | 手作工坊 | Hands-on making, including kokedama and shimekazari | Make a moss ball planter |
| `class` | Class | 课程 | Guided practice in calligraphy, ikebana or language | Introductory brush writing |
| `exhibition` | Exhibition | 展览 | Art, design, history and curated displays | Woodblock prints of Edo |
| `matsuri` | Matsuri | 祭典 | Community festivals with multiple activities | Summer bon odori festival |
| `market` | Market | 市集 | Fairs, vendor stalls and pop-up markets | Weekend makers’ fair |
| `performance` | Performance | 演出 | Live music, taiko, dance and theater | Evening taiko concert |
| `film` | Film | 电影放映 | Screenings and film programs | Animated shorts matinee |
| `talk` | Talk | 讲座 | Lectures, panels, readings and interviews | Meet a literary translator |
| `food_tasting` | Food tasting | 美食品鉴 | Guided tastings, samples and pairing flights | Compare three kinds of miso |
| `seasonal` | Seasonal | 季节活动 | Seasonal viewing, including sakura and momiji | Autumn maple walk |
| `family` | Family | 亲子活动 | Activities designed for children and caregivers together | Parent and child story hour |
| `fireworks` | Fireworks | 烟花大会 | Firework displays and viewing nights | Riverside hanabi evening |

## Interface
<!-- ui -->

| Key | English | 中文 | What it covers | Example event interaction |
| --- | --- | --- | --- | --- |
| `location` | Location | 位置 | A place or meeting point | Find the garden walk entrance |
| `open_now` | Open now | 营业中 | Live availability or a filter for open venues | Check whether a market is open |
| `hours` | Hours | 营业时间 | Regular opening times and schedules | Check gallery hours for a print show |
| `website` | Website | 官网 | External site or official program | Read a festival program |
| `instagram` | Instagram | Instagram 主页 | Social photo link, shown as an original sparkling print | See photos from a pottery fair |
| `directions` | Go | 导航 | Directions to a destination | Navigate to a tea gathering |
| `save` | Save | 收藏 | Add a bookmark | Save a screening |
| `saved` | Saved | 已收藏 | Active bookmark, tap to remove | Unsave a screening |
| `stamp` | Stamp | 盖章 | Record a visit | Collect a stamp after a concert |
| `book` | Stamp book | 集章册 | Browse the visit journal | Revisit a festival stamp |
| `search` | Search | 搜索 | Enter a query | Look up ikebana classes |
| `filter` | Filter | 筛选 | Narrow the results | Show weekend workshops |
| `list` | List | 列表 | Switch to a list | Scan upcoming gallery talks |
| `map` | Map | 地图 | Switch to the map | Locate fireworks viewing spots |
| `share` | Share | 分享 | Share a link | Send a friend a film listing |

## Use and regeneration

Edit [SVG sources](icons/) and the tables above. The generator reads the group comments, keys and labels, checks them against the source filenames, and emits the [React components](../../components/icons/), preview catalog and [sprites](../../public/icons/). Run `npm run icons` to regenerate and `npm run icons:check` to verify the committed output and contrast. No network access or map key is required.

```tsx
import { GroceryIcon, MapPin, shopIcons } from "./components/icons";

const Brush = shopIcons.stationery;
<GroceryIcon size={16} title="Grocery" />;
<Brush />;
<MapPin kind="event" name="market" selected title="Weekend market" />;
```

Without a title, the glyph or pin is decorative. Label the parent control and give it a 44 × 44 CSS pixel target. `MapPin` uses the same transparent 44 × 44 sprites as the map. Default and selected event disks have diameters of 36 and 43 px. Shop drops use smaller ink cores of 25 and 29 px. Selection adds an indigo rim and grows the silhouette, so color alone never carries the state.

Use the [MapLibre sprite format](https://maplibre.org/maplibre-style-spec/sprite/) with the absolute URL ending in `/icons/sprite`, without a file extension. Preserve the base style’s sprite when registering an additional sprite. Image IDs are `shop-grocery`, `event-market`, `ui-search`, etc. For pins use `pin-shop-grocery` or `pin-event-market` and append `-selected` when active. Prefix IDs with the registered sprite namespace when using multiple sprites. At `icon-size: 1` a centered event sits on the coordinate. Use `icon-offset: [0, -17]` for a centered shop sprite to place its tip on the coordinate. Keep the full square when hit testing. Both density variants have identical logical coordinates.

## Map contrast

The [WCAG 2.2 non-text contrast criterion](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) calls for at least 3:1 for essential graphics against adjacent colors. [The automated check](../../scripts/icons/contrast.mjs) uses unrounded sRGB ratios and the [Washi tokens](../../app/design-preview/tokens.css).

| Pair | Minimum contrast |
| --- | --- |
| White event glyph on vermilion | 5.33:1 |
| Paper shop glyph on ink | 15.10:1 |
| Dark contour against its light outline | 10.13:1 |
| Ink or indigo against seven [OpenFreeMap Liberty](https://tiles.openfreemap.org/styles/liberty) fills | 5.72:1 |
| Stronger of the dark and light edges against every pixel of the [illustrated map](../../app/design-preview/washi.webp) | 3.18:1 |

The Liberty sample includes background, park over background, water, minor road, primary road, motorway and building. A white line separates vermilion from the dark rim, so the red never has to contrast directly with blue water. This test covers solid colors and the illustration. Recheck live labels, overlays and changed map styles when integrating the map.
