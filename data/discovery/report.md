# Finding Japan in NYC — first-wave discovery

December 12, 2026 · Overture Places 2026-11-18.0 · [Attribution](NOTICE.md) · [Review rubric](rubric.md)

**449 candidates for review** from 10,634 queued judgments. These include 259 yes decisions and 190 weaker leads. The brand update recovered BOOKOFF, bringing branch-level test recall from 9/12 to **10/12 (83.3%)**, below the 100% target. A separate random audit of excluded rows found **0 in scope out of 200**.

Claude’s local handoff is `data/discovery/candidates_20261212.jsonl`. Match Google place IDs and check the branch, public access, duplicates and operating status before approval. **25 records have a closure flag.** No closure flag does not imply open. Some names describe event programs, offices or former branches. One unrelated gambling link was removed from Koku’s export record. No Google matching, Instagram scraping, separate Foursquare download or database writes took place.

## Coverage

| Stage | Rows |
|---|---:|
| Bounding box | 539,951 |
| Manhattan, Brooklyn and Queens polygons | 446,201 |
| Signal matches and retained records | 58,351 |
| Deduplicated pool | 58,194 |
| Queued | 10,634 |
| Judged | 10,634 |
| Validated | 10,634 |
| Candidates | 449 |

| Borough | Area | Pool | Judged | Yes | Candidates |
|---|---:|---:|---:|---:|---:|
| Manhattan | 250,522 | 39,598 | 6,128 | 174 | 296 |
| Brooklyn | 107,996 | 10,244 | 2,220 | 51 | 83 |
| Queens | 87,683 | 8,352 | 2,286 | 34 | 70 |

| Tier | Pool | Judged | Yes | Candidates |
|---|---:|---:|---:|---:|
| 1 · direct signals | 7,172 | 7,172 | 198 | 299 |
| 2 · category and cluster | 462 | 462 | 13 | 22 |
| 3 · category alone | 20,976 | 3,000 | 48 | 128 |
| Audit only | 29,584 | 0 | 0 | 0 |

Three 300 m circles cover St Marks Place/E 9th Street, Midtown East and Japan Village. Tier 3 retained its top 3,000 names by romaji score. The other 17,976 remain outside the production queue in `tier3_rest.jsonl`. Coffee alone and cluster alone do not qualify. All tiers and audit-only rows remain in `pool.jsonl`.

| Review | Batches | Judged | Yes | Candidates |
|---|---:|---:|---:|---:|
| Full rubric · up to 100 | 99 | 9,799 | 250 | 429 |
| Restaurant check · up to 300 | 3 | 835 | 9 | 20 |

The short check looked for a shop, tea house, sweets, bakery or cultural spot behind a restaurant category. Examples retained include HARBS SoHo, Dainobu Gourmet Deli and DASHI OKUME Brooklyn.

Codex reviewed compact listing summaries, including abbreviated labels and shortened names, and recorded the positive and uncertain positions. The transcription script expanded the remaining positions in each submitted batch as negatives and supplied standard reasons and draft copy. The rubric stayed fixed. Validation checked ID coverage, uniqueness, fields, types, category, score range and word limits. This is a first-pass review. Sparse listings, misleading categories and imprecise geocoding can affect decisions.

## Brand update

The original cache covered 296 local Wikidata IDs. Only one matched Japan. The expanded directory contains **517 entities** and **2,130 English and Japanese labels and aliases**. It covers selected Wikidata brand and chain classes, retail businesses and matching local IDs with Japanese origin or headquarters. It cannot cover every Japanese company.

We compared primary names across all 446,201 area records with the cached names. Matching uses Unicode normalization, case folding, removal of punctuation, spaces and New York or NYC, then exact equality. The matcher also accepts a trailing street address corroborated by the record. It stores matching Wikidata IDs separately from provider IDs. No keywords changed.

| Previous status | New Tier 1 rows |
|---|---:|
| Deferred Tier 3 | 3 |
| No tier | 3 |
| Previously outside the pool | 35 |
| **Total** | **41** |

Of 57 name matches, 16 were already Tier 1. The original 101 batches and 10,593 judgments were preserved. Only the 41 additions went through the full rubric in batch 102. All 3,000 original Tier 3 selections stayed in place.

- **2 yes** — BOOKOFF at 49 W 45th St and % Arabica at 20 Old Fulton St.
- **3 possible** — Grand Seiko at a multibrand dealer, Billionaire Boys Club with uncertain Japanese focus and a closed Samantha Thavasa listing with an e-commerce category.
- **36 no** — these include unrelated US LOFT stores, offices and a car dealership. A brand match triggers review only.

## Decision categories

| Category | Judged | Yes | Possible | Candidates |
|---|---:|---:|---:|---:|
| Grocery | 66 | 31 | 35 | 66 |
| Stationery | 3 | 2 | 1 | 3 |
| Books and manga | 6 | 4 | 2 | 6 |
| Anime and games | 46 | 19 | 27 | 46 |
| Home goods | 15 | 8 | 7 | 15 |
| Japanese brand | 42 | 34 | 8 | 42 |
| Bakery and sweets | 69 | 50 | 19 | 69 |
| Cafe and tea | 84 | 55 | 29 | 84 |
| Cultural spots | 90 | 44 | 46 | 90 |
| Other | 10,213 | 12 | 16 | 28 |

Clear negatives use `other`. Possible leads are no decisions with confidence of at least 0.30. Treat confidence as a rubric score. Overture’s confidence is separate in `source_confidence`.

## Calibration

**21/21 correct** on binary decisions, above the 90% threshold. All 11 matched tune places entered Tier 1 and were retained. The other 10 examples were clear negatives. The reviewer knew the tune labels. The test split is reported separately below.

**Kettl Matcha Sen Mon Ten, 38 Norman Ave — not in Overture (source gap).** Reserve for the later Google IDs-only pass. No other branch was substituted.

All three provisional names matched after normalizing case and the Fifth/5th spelling. Distances are great-circle estimates to the median coordinates of Overture records at each supplied address in the same borough. They meet the 150 m limit. The reference points come from the same source as the matches.

| Place | Supplied address | Overture address | Reference rows | Distance |
|---|---|---|---:|---:|
| Uniqlo Fifth Avenue | 666 5th Ave | 660 5th Ave | 54 | 54.9 m |
| Japan Village | 934 3rd Ave | 253 36th St | 13 | 14.8 m |
| Sakura-Ya | 73-05 Austin St | 72-50 Austin St | 2 | 56.9 m |

## Test recall by branch

The initial evaluation scored 9/12 by location. The test list had appeared during setup, and the known BOOKOFF miss motivated the general brand fix. The revised 10/12 measures recovery on this same split and is not a blind estimate.

| Test place | Result | Branch evidence or reason |
|---|---|---|
| BOOKOFF New York | Hit | Previously Tier 3 rank 12,105. The address in `BookOff 49 W 45th NY` matches 49 W 45th St. The remaining name matches [Book Off (Q893011)](https://www.wikidata.org/wiki/Q893011) in Tier 1. |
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

Verify Midoriya and Fujisan alongside Kettl at 38 Norman Ave during the IDs-only pass.

## Miss estimate for excluded rows

After brand promotion, 47,560 rows remained outside the review queue. We allocated 200 draws proportionally to the sizes of the two groups, rounded to whole rows. Within each group, we sampled without replacement from sorted IDs using Python seed 20261214. The sample and decisions are in the local files `miss_sample.jsonl` and `miss_results.jsonl`.

| Group | Population | Reviewed | In scope |
|---|---:|---:|---:|
| Deferred Tier 3 | 17,976 | 76 | 0 |
| No tier | 29,584 | 124 | 0 |
| **Total** | **47,560** | **200** | **0** |

The observed in-scope rate was **0%**. The approximate one-sided 95% upper bound is 1.5% under a binomial approximation. This sample cannot rule out rare misses or measure places absent from the pool. The review used the same rubric and listing evidence, including names, categories, addresses and available website or brand details. Some records have little identifying information. The result is below the trigger of more than four hits. No cap or tier rule changed as a result of this audit. These 200 checks are counted separately from production judgments.

## Homepage checks and negative audit

Of 65 borderline listings, 62 received one HTTPS homepage request each, one second apart. 30 returned HTTP 200 and 26 provided usable title or description text, including both new checks. 20 redirected, one returned 404, seven failed DNS and four failed certificate checks. Redirects were not followed. Japanklyn Lab had no URL. Min Matcha and the Tatami Tea Room lacked an identifiable official homepage. Codex reassessed all 65, relying on the listing when metadata was inconclusive.

In the initial queue, **0 of 200 random no decisions flipped to yes** on a second Codex review (0% observed). Sampling used sorted negative IDs without replacement and Python seed 20261212. The second pass included full names, categories, addresses and domains. With zero flips the approximate one-sided 95% upper bound is 1.5% under a binomial model. The same reviewer performed both passes. The result cannot measure omissions from the queue or source.

## 50 yes decisions for Aya to spot-check

Random sample without replacement, seed 20261213. Verify the branch, scope and current operating status.

| # | Place | Borough | Overture address | Category | Closed flag |
|---:|---|---|---|---|---|
| 1 | Katagiri Japanese Grocery | Manhattan | 224 E 59th St | grocery | — |
| 2 | Keki Modern Cakes | Manhattan | 79 Mott St | bakery_sweets | — |
| 3 | Mochinut | Manhattan | 1001 6th Ave | bakery_sweets | Flagged |
| 4 | Taiyaki | Manhattan | 236 E 9th St | bakery_sweets | — |
| 5 | Korin | Manhattan | 57 Warren St | home_goods | — |
| 6 | Seito Trading | Queens | 41-26 27th St | home_goods | — |
| 7 | Kaikai Kiki New York | Queens | 5-17 46th Rd | culture_spot | — |
| 8 | Mode & Classic LLC / Kimono Hiro in NY | Manhattan | 1133 Broadway | other | — |
| 9 | Tokyo Taiyaki | Manhattan | 9 St Marks Pl | bakery_sweets | — |
| 10 | Cafe Japon | Brooklyn | 934 3rd Ave | cafe_tea | — |
| 11 | Nippon Cha | Brooklyn | 214 Bedford Ave | cafe_tea | — |
| 12 | Washitsu | Manhattan | 889 Broadway | culture_spot | — |
| 13 | Hokkaido Baked Cheese Tart K-town | Manhattan | 315 5th Ave | bakery_sweets | — |
| 14 | Isshiki Salud | Manhattan | 183 Grand St | cafe_tea | — |
| 15 | Nippon Cha | Queens | 39-34 Bell Blvd | cafe_tea | — |
| 16 | Mochinut | Manhattan | 124 2nd Ave | bakery_sweets | — |
| 17 | Shiseido | Manhattan | 900 3rd Ave | japanese_brand | — |
| 18 | Galerie Kitsuné | Brooklyn | 108 Bond St | culture_spot | — |
| 19 | Cha Cha Matcha (DUMBO) | Brooklyn | 55 Water St | cafe_tea | — |
| 20 | Joan B Mirviss LTD | Manhattan | 39 E 78th St | culture_spot | — |
| 21 | Shinbashi 72 | Manhattan | 218 W 72nd St | grocery | — |
| 22 | Japanklyn Lab | Brooklyn | 934 3rd Ave 2nd fl | other | — |
| 23 | Sunrise Mart Midtown | Manhattan | 12 E 41st St | grocery | — |
| 24 | Sachiyo Ito & Company Inc | Manhattan | 405 W 23rd St Ste 4G | culture_spot | — |
| 25 | Davelle | Manhattan | 102 Suffolk St | cafe_tea | — |
| 26 | Matsunosuke | Manhattan | 58 W 8th St | bakery_sweets | — |
| 27 | J-Petal | Brooklyn | 4715 8th Ave | bakery_sweets | — |
| 28 | Tokuyamatcha & Onigirazu Bar | Manhattan | 627 E 6th St | cafe_tea | — |
| 29 | Japanese Hill-and-Pond Garden | Brooklyn | 1000 Washington Ave | culture_spot | — |
| 30 | The Nippon Gallery | Manhattan | 145 W 57th St | culture_spot | — |
| 31 | Osakana Midtown | Manhattan | 370 Lexington Ave | grocery | — |
| 32 | Mochii | Queens | 13617 39th Ave Ste C2 | bakery_sweets | — |
| 33 | Uniqlo Soho | Manhattan | 546 Broadway | japanese_brand | — |
| 34 | Bonsai of Brooklyn | Brooklyn | 2418 McDonald Ave | other | — |
| 35 | MUJI USA | Manhattan | 75 9th Ave | japanese_brand | — |
| 36 | Matchaful | Brooklyn | 44 Washington Ave | cafe_tea | — |
| 37 | Cha Cha Matcha (MOYNIHAN) | Manhattan | 421 8th Ave, suite 40 | cafe_tea | — |
| 38 | Harbs SoHo | Manhattan | 465 W Broadway | bakery_sweets | — |
| 39 | Patisserie Fouet | Manhattan | 15 E 13th St | bakery_sweets | — |
| 40 | Osakana East Village | Manhattan | 42 1/2 St Marks Pl | grocery | — |
| 41 | Hi-collar | Manhattan | 231 E 9th St | cafe_tea | — |
| 42 | The Nippon Club, Inc. | Manhattan | 145 W 57th St | culture_spot | — |
| 43 | Foula Store/kate Of Tokyo Inc. （フーラストア） | Manhattan | 120 W 25th St | japanese_brand | — |
| 44 | The Nippon Gallery | Manhattan | 604 5th Ave 5th Fl | culture_spot | — |
| 45 | Sorate | Manhattan | 103 Sullivan St | cafe_tea | — |
| 46 | Nippon Cha Fulton Center | Manhattan | 200 Broadway | cafe_tea | — |
| 47 | Ippodo Gallery | Manhattan | 35 N Moore St | culture_spot | — |
| 48 | Zenchai Matcha Cafe | Manhattan | 94 Rivington St | cafe_tea | — |
| 49 | Sakura-Ya | Queens | 72-50 Austin St | grocery | — |
| 50 | Teso Life | Queens | 13690 Roosevelt Ave | other | — |
