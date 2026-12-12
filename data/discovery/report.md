# Finding Japan in NYC — first-wave discovery

December 12, 2026 · Overture Places 2026-11-18.0 · [Attribution](NOTICE.md) · [Review rubric](rubric.md)

**444 candidates for review** from 10,593 judgments. These include 257 yes decisions and 187 weaker leads. Branch-level test recall was **9/12 (75%)**, below the 100% target.

Claude’s local handoff is `data/discovery/candidates_20261212.jsonl`. Match Google place IDs and check the branch, public access, duplicates and operating status before approval. **24 records have a closure flag.** No closure flag does not imply open. Some names describe event programs, offices or former branches. One unrelated gambling link was removed from Koku’s export record. No Google matching, Instagram scraping, separate Foursquare download or database writes took place.

## Coverage

| Stage | Rows |
|---|---:|
| Bounding box | 539,951 |
| Manhattan, Brooklyn and Queens polygons | 446,201 |
| Signal matches and retained records | 58,316 |
| Deduplicated pool | 58,159 |
| Queued | 10,593 |
| Judged | 10,593 |
| Validated | 10,593 |
| Candidates | 444 |

| Borough | Area | Pool | Judged | Yes | Candidates |
|---|---:|---:|---:|---:|---:|
| Manhattan | 250,522 | 39,572 | 6,098 | 173 | 292 |
| Brooklyn | 107,996 | 10,239 | 2,213 | 50 | 82 |
| Queens | 87,683 | 8,348 | 2,282 | 34 | 70 |

| Tier | Pool | Judged | Yes | Candidates |
|---|---:|---:|---:|---:|
| 1 · direct signals | 7,131 | 7,131 | 196 | 294 |
| 2 · category and cluster | 462 | 462 | 13 | 22 |
| 3 · category alone | 20,979 | 3,000 | 48 | 128 |
| Audit only | 29,587 | 0 | 0 | 0 |

Three 300 m circles cover St Marks Place/E 9th Street, Midtown East and Japan Village. Tier 3 retained its top 3,000 names by romaji score. The other 17,979 remain unjudged in `tier3_rest.jsonl`. Coffee alone and cluster alone do not qualify. All tiers and audit-only rows remain in `pool.jsonl`.

| Review | Batches | Judged | Yes | Candidates |
|---|---:|---:|---:|---:|
| Full rubric · up to 100 | 98 | 9,758 | 248 | 424 |
| Restaurant check · up to 300 | 3 | 835 | 9 | 20 |

The short check looked for a shop, tea house, sweets, bakery or cultural spot behind a restaurant category. Examples retained include HARBS SoHo, Dainobu Gourmet Deli and DASHI OKUME Brooklyn.

Codex reviewed compact listing summaries, including abbreviated labels and shortened names, and recorded the positive and uncertain positions. The transcription script expanded the remaining positions in each submitted batch as negatives and supplied standard reasons and draft copy. The rubric stayed fixed. Validation checked ID coverage, uniqueness, fields, types, category, score range and word limits. This is a first-pass review. Sparse listings, misleading categories and imprecise geocoding can affect decisions.

## Decision categories

| Category | Judged | Yes | Possible | Candidates |
|---|---:|---:|---:|---:|
| Grocery | 66 | 31 | 35 | 66 |
| Stationery | 3 | 2 | 1 | 3 |
| Books and manga | 5 | 3 | 2 | 5 |
| Anime and games | 46 | 19 | 27 | 46 |
| Home goods | 15 | 8 | 7 | 15 |
| Japanese brand | 39 | 34 | 5 | 39 |
| Bakery and sweets | 69 | 50 | 19 | 69 |
| Cafe and tea | 83 | 54 | 29 | 83 |
| Cultural spots | 90 | 44 | 46 | 90 |
| Other | 10,177 | 12 | 16 | 28 |

Clear negatives use `other`. Possible leads are no decisions with confidence of at least 0.30. Treat confidence as a rubric score. Overture’s confidence is separate in `source_confidence`.

## Calibration

**21/21 correct** on binary decisions, above the 90% threshold. All 11 matched tune places entered Tier 1 and were retained. The other 10 examples were clear negatives. The reviewer knew the tune labels. The separate test split measures held-out recall.

**Kettl Matcha Sen Mon Ten, 38 Norman Ave — not in Overture (source gap).** Reserve for the later Google IDs-only pass. No other branch was substituted.

All three provisional names matched after normalizing case and the Fifth/5th spelling. Distances are great-circle estimates to the median coordinates of Overture records at each supplied address in the same borough. They meet the 150 m limit. The reference points come from the same source as the matches.

| Place | Supplied address | Overture address | Reference rows | Distance |
|---|---|---|---:|---:|
| Uniqlo Fifth Avenue | 666 5th Ave | 660 5th Ave | 54 | 54.9 m |
| Japan Village | 934 3rd Ave | 253 36th St | 13 | 14.8 m |
| Sakura-Ya | 73-05 Austin St | 72-50 Austin St | 2 | 56.9 m |

## Test recall by branch

Scored by location after the initial decisions. No held-out places were added to the queue. The test list had been displayed during the initial setup, so this was not a blinded evaluation.

| Test place | Result | Branch evidence or reason |
|---|---|---|
| BOOKOFF New York | Miss | 49 W 45th St was in Tier 3 at rank 12,105, outside the 3,000 cap. No keyword or cluster match. |
| K. Minamoto | Hit | 604 5th Ave · Tier 1 |
| Beard Papa’s East Village | Hit | 11 Saint Marks Pl, Manhattan · Tier 2 |
| Dainobu | Hit | 498 6th Ave · Tier 3 |
| MUJI Williamsburg | Hit | 200 Wythe Ave · Tier 1 |
| Midoriya Japanese Market, Park Slope | Miss | Overture placed the 60 5th Ave row in Manhattan. It remains a possible lead with a location warning. The Williamsburg branch does not count. |
| Kettl Greenpoint | Hit | 70 Greenpoint Ave · Tier 1 |
| Ten Ichi Mart | Hit | 118 Smith St · Tier 3 |
| Japanese Hill-and-Pond Garden | Hit | Named garden inside Brooklyn Botanic Garden at 1000 Washington Ave, same grounds as the supplied 990 Washington entrance · Tier 1 |
| The Noguchi Museum | Hit | 9-01 33rd Rd · Tier 3 |
| Fujisan Japanese Market | Miss | No matching name, alias or domain in the Queens extract. Other records at 22-56 31st St could not establish this market. |
| Taiyo Foods | Hit | 45-08 44th St · Tier 1 |

For the next run, add BOOKOFF as a keyword. Verify Midoriya and Fujisan alongside Kettl at 38 Norman Ave during the IDs-only pass. Retain the original evaluation for comparison.

## Homepage checks and negative audit

Of 63 borderline listings, 60 received one HTTPS homepage request each, one second apart. 28 returned HTTP 200 and 24 provided usable title or description text. 20 redirected, one returned 404, seven failed DNS and four failed certificate checks. Redirects were not followed. Japanklyn Lab had no URL. Min Matcha and the Tatami Tea Room lacked an identifiable official homepage. Codex reassessed all 63, relying on the listing when metadata was inconclusive.

**0 of 200 random no decisions flipped to yes** on a second Codex review (0% observed). Sampling used sorted negative IDs without replacement and Python seed 20261212. The second pass included full names, categories, addresses and domains. With zero flips the approximate one-sided 95% upper bound is 1.5% under a binomial model. The same reviewer performed both passes. The result cannot measure omissions from the queue or source.

## 50 yes decisions for Aya to spot-check

Random sample without replacement, seed 20261213. Verify the branch, scope and current operating status.

| # | Place | Borough | Overture address | Category | Closed flag |
|---:|---|---|---|---|---|
| 1 | Tadaima | Brooklyn | 51 35th St Bldg 5, 2nd floor | bakery_sweets | — |
| 2 | Taiyaki Nyc - Williamsburg | Brooklyn | 294 Bedford Ave | bakery_sweets | — |
| 3 | Beard Papa's | Manhattan | 2167 Broadway | bakery_sweets | Flagged |
| 4 | DASHI OKUME Brooklyn | Brooklyn | 50 Norman Ave | grocery | — |
| 5 | MUJI Chelsea | Manhattan | 16 W 19th St | japanese_brand | — |
| 6 | MUJI Williamsburg | Brooklyn | 200 Wythe Ave | japanese_brand | — |
| 7 | Tokyo Rebel | Manhattan | 158 Allen St | other | — |
| 8 | Matchaful | Manhattan | 250 Vesey St | cafe_tea | — |
| 9 | MUJI Times Square | Manhattan | 620 8th Ave | japanese_brand | — |
| 10 | MUJI Fifth Avenue | Manhattan | 475 5th Ave | japanese_brand | — |
| 11 | Tokyo Taiyaki | Manhattan | 9 St Marks Pl | bakery_sweets | — |
| 12 | UNIQLO Hudson Yards | Manhattan | 500 W 33rd St Space #RU218 | japanese_brand | — |
| 13 | Sanrio Times Square | Manhattan | 1565 Broadway | anime_games | — |
| 14 | Matchaful Café & Ritual Bar | Brooklyn | 92 Berry St | cafe_tea | — |
| 15 | Beard Papa's | Manhattan | 29 John St | bakery_sweets | — |
| 16 | Hokkaido Baked Cheese Tart K-town | Manhattan | 315 5th Ave | bakery_sweets | — |
| 17 | Takahachi Bakery | Manhattan | 25 Murray St | bakery_sweets | — |
| 18 | Aokō Matcha - Chinatown | Manhattan | 81 Chrystie St | cafe_tea | — |
| 19 | Kaori's Closet Tokyo | Manhattan | 71 W Houston St | japanese_brand | — |
| 20 | Sunrise Mart | Manhattan | 494 Broome St | grocery | — |
| 21 | Mitsuki Japanese Market | Brooklyn | 703 Manhattan Ave | grocery | — |
| 22 | Washitsu | Manhattan | 889 Broadway | culture_spot | — |
| 23 | Shinbashi 72 | Manhattan | 218 W 72nd St | grocery | — |
| 24 | Japanklyn Lab | Brooklyn | 934 3rd Ave 2nd fl | other | — |
| 25 | Sunrise Mart Midtown | Manhattan | 12 E 41st St | grocery | — |
| 26 | Mochi Mochi Donut | Manhattan | 33 W 32nd St Ste C | bakery_sweets | — |
| 27 | Toy Tokyo | Manhattan | 91 2nd Ave | anime_games | — |
| 28 | Mochiido | Queens | 13515 40th Rd | bakery_sweets | — |
| 29 | Cha Cha Matcha | Manhattan | 922 Broadway | cafe_tea | — |
| 30 | Mochii | Brooklyn | 445 Albee Sq | bakery_sweets | — |
| 31 | Seito Trading | Queens | 41-26 27th St | home_goods | — |
| 32 | Taiyo Foods Japanese Grocery Store | Queens | 45-08 44th St | grocery | — |
| 33 | Aoko Matcha - FIDI | Manhattan | 40 Gold St | cafe_tea | — |
| 34 | Kaede Kimonos Sales and Rental | Manhattan | 347 W 36th St | other | — |
| 35 | Bonsai of Brooklyn | Brooklyn | 2418 McDonald Ave | other | — |
| 36 | Kinokuniya Bookstores | Manhattan | 10 W 49th St | books_manga | — |
| 37 | Galerie Kitsuné | Brooklyn | 108 Bond St | culture_spot | — |
| 38 | Uniqlo | Manhattan | 510 5th Ave | japanese_brand | — |
| 39 | Harbs SoHo | Manhattan | 465 W Broadway | bakery_sweets | — |
| 40 | Anime Castle | Queens | 35-32 Union St | anime_games | — |
| 41 | Japanese Hill-and-Pond Garden | Brooklyn | 1000 Washington Ave | culture_spot | — |
| 42 | Daiso - Japanese Household Goods | Manhattan | 220 E 57th St | japanese_brand | — |
| 43 | Cha Cha Matcha (MADISON) | Manhattan | 477 Madison Avenue | cafe_tea | — |
| 44 | Korin | Manhattan | 57 Warren St | home_goods | — |
| 45 | Sieve Cafe: Matcha & Coffee | Queens | 7-57 Seneca Ave | cafe_tea | — |
| 46 | Ikebana Flower New York | Manhattan | 1133 Broadway | culture_spot | — |
| 47 | Brooklyn Kura | Brooklyn | 34 34th St | culture_spot | — |
| 48 | Ippodo Gallery | Manhattan | 35 N Moore St | culture_spot | — |
| 49 | Mochii | Queens | 13617 39th Ave Ste C2 | bakery_sweets | — |
| 50 | Joan B Mirviss LTD | Manhattan | 39 E 78th St | culture_spot | — |
