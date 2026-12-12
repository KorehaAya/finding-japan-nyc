"""Surface possible hours, dates and related links from already saved pages."""

import argparse
import re

from common import D, load, site
from review import visible

SIGNALS = re.compile(
    r"\b(?:hours|opening|appointment|closed|moved|relocated|daily|mon(?:day)?|sunday|weekdays?|weekends?)\b|"
    r"\b\d{1,2}(?::\d\d|\s*[ap]\.?m\.?)|\b20\d\d\b|\d{1,2}/\d{1,2}/\d{2,4}|営業時間|定休日|閉店|移転|イベント",
    re.IGNORECASE,
)


def evidence(domain, rows, pattern):
    print(domain, [(i, r["name"], r["address"].get("freeform")) for i, r in rows])
    cache = load(D / "sites" / (domain + ".json"))
    print("Skipped", cache["skips"])
    for index, page in enumerate(cache["pages"]):
        print(index, page["url"], page["result"])
        text = visible(page)
        end = 0
        for match in pattern.finditer(text):
            if match.start() < end - 45:
                continue
            start = max(0, match.start() - 65)
            end = match.end() + 115
            print(start, text[start:end])
        for block in page.get("ld", []):
            if re.search(r"openingHours|startDate|endDate", str(block)):
                print("Check structured data on page", index)
                break
        for url, label in page.get("links", {}).items():
            if pattern.search(label + " " + url):
                print(label, url)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("domain", nargs="?")
    parser.add_argument(
        "--pattern", help="Override the default case-insensitive pattern"
    )
    args = parser.parse_args()
    grouped = {}
    for i, row in enumerate(load(D / "input.json")):
        grouped.setdefault(site(row["website"]), []).append((i, row))
    for domain, rows in sorted(grouped.items()):
        if args.domain in (None, domain):
            evidence(
                domain,
                rows,
                re.compile(args.pattern, re.IGNORECASE) if args.pattern else SIGNALS,
            )
