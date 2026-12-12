"""Bounded official-site crawler. One worker owns every host of a site."""

import argparse
import ipaddress
import json
import re
import socket
import time
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from urllib.parse import urljoin, urlsplit, urlunsplit

import requests
from bs4 import BeautifulSoup
from common import AGENT, LOCK, NY, STATE, UA, D, host, load, site, write
from protego import Protego

CACHE = D / "sites"
CACHE.mkdir(exist_ok=True)
SEEDS = {"bbg.org", "japansociety.org", "noguchi.org", "japanvillage.com"}
# Off-domain listings, booking services, social platforms and known mismatches.
SKIP = {
    "google.com",
    "google.co.jp",
    "facebook.com",
    "instagram.com",
    "yelp.com",
    "x.com",
    "twitter.com",
    "linktr.ee",
    "airbnb.com",
    "dinnerout.com",
    "eventseeker.com",
    "hotplate.com",
    "weeblyte.com",
    "hub.biz",
    "skyscrapercenter.com",
    "mealkeyway.com",
    "dine.online",
    "teespring.com",
    "columbiadebate.com",
    "navratan.us",
    "giaoduchdt.com",
    "hmw-sud.com",
    "stumptowncoffee.com",
    "cipriani.com",
    "andranorrisgallery.com",
}
BAD = re.compile(
    r"(?:^|/)(?:wp-admin|login|log-in|sign-in|signin|accounts?|checkout|cart|register|auth|members|search|cdn-cgi|password)(/|$)|\.(?:pdf|jpg|png|zip|gif|svg|mp4|css|js|xml|ics|webp)$",
    re.IGNORECASE,
)
REDIRECTS = {301, 302, 303, 307, 308}
LIMIT = 5


def clean(url, domain):
    try:
        p = urlsplit(url)
        if (
            p.scheme not in ("http", "https")
            or p.username
            or p.password
            or p.port not in (None, 443, 80)
        ):
            return None
        if (
            not p.hostname
            or site(url) != domain
            or domain in SKIP
            or BAD.search(p.path)
        ):
            return None
        if "\\" in url or any(ord(c) < 32 for c in url) or len(url) > 1500:
            return None
        if re.search(
            r"(?:^|&)(?:token|session|password|auth|redirect|add-to-cart)=",
            p.query,
            re.IGNORECASE,
        ):
            return None
        q = "&".join(
            x
            for x in p.query.split("&")
            if not re.match(r"(utm_|fbclid=|gclid=|y_source=)", x, re.IGNORECASE)
        )
        return urlunsplit(("https", host(url), p.path or "/", q, ""))
    except ValueError:
        return None


def parse(body, url, domain):
    soup = BeautifulSoup(body, "html.parser")
    structured = []
    for tag in soup.select('script[type="application/ld+json"]'):
        try:
            structured.append(json.loads(tag.get_text()))
        except (ValueError, RecursionError):
            pass
    title = soup.title.get_text(" ", strip=True) if soup.title else ""
    links = {}
    for a in soup.select("a[href]"):
        href = a.get("href", "").strip()
        if href.startswith(("#", "tel:", "mailto:", "javascript:")):
            continue
        try:
            target = clean(urljoin(url, href), domain)
        except ValueError:
            continue
        if target and target != url:
            label = (
                " ".join(a.get_text(" ", strip=True).split())[:140]
                or str(a.get("aria-label", ""))[:100]
            )
            if label or target not in links:
                links[target] = label
    for t in soup(["script", "style", "svg", "noscript", "template", "iframe", "head"]):
        t.decompose()
    text = "\n".join(" ".join(s.split()) for s in soup.stripped_strings if s.strip())
    if re.search(
        r"just a moment|attention required|access denied|verify you are human|security check|robot check|checking your browser|password protected|captcha|domain for sale",
        title,
        re.IGNORECASE,
    ):
        return {"result": "blocked", "title": title[:100]}
    return {
        "result": "ok" if text or structured else "empty",
        "title": title[:150],
        "text": text,
        "ld": structured,
        "links": links,
    }


def score(url, label, domain):
    path = urlsplit(url).path.strip("/").lower()
    s = (label + " " + path).lower().replace("-", " ").replace("_", " ")
    if re.search(
        r"policy|privacy|terms|blog/tag|private event|book an event|event rental|catering|wholesale|career|directions/maps|past events|/product/|/products/|/collections/|event space|wedding|newsletters?",
        s,
    ):
        return 0
    event = bool(
        re.search(
            r"\b(?:events?|calendar|programs?|what.s on|exhibitions?|workshops?|happenings|upcoming|classes)\b|イベント",
            s,
        )
    )
    points = 0
    if re.search(
        r"\b(?:new york|nyc|brooklyn|queens|manhattan|soho|flushing|midtown|east village|williamsburg)\b",
        s,
    ):
        points = 76
    if re.search(
        r"\b(?:hours|locations?|visit(?: us)?|access|find us|our stores?|store list|our shops?|caf[eé]s?|store locator|where to find us)\b|店舗|営業時間",
        s,
    ):
        points = max(points, 87)
    if re.match(r"^(?:stores?|shops?|contact|contact us|about us|about)(?:\s|$)", s):
        points = max(points, 55)
    if event:
        points = max(points, 102 if domain in SEEDS else 79)
        if re.search(r"calendar|upcoming|all events|what.s on", s):
            points += 10
    if re.search(r"202[0-5]|2026[/ -]0?[1-9]\b|2026[/ -]1[01]\b", path):
        return 0
    return points - min(15, len(path) // 8) if points else 0


class Site:
    def __init__(self, domain, rows):
        self.domain = domain
        self.file = CACHE / (domain + ".json")
        self.rows = rows
        self.data = (
            load(self.file)
            if self.file.exists()
            else {"pages": [], "robots": {}, "log": [], "skips": {}, "delay": 1.1}
        )
        self.session = requests.Session()
        self.session.trust_env = False
        self.session.headers.update(
            {
                "User-Agent": UA,
                "Accept": "text/html, application/xhtml+xml, text/plain;q=0.9",
            }
        )
        self.rules = {}

    def record(self):
        write(self.file, self.data)

    def request(self, url, robot=False):
        log = self.data["log"]
        if log:
            time.sleep(max(0, log[-1]["time"] + self.data["delay"] - time.time()))
        entry = {
            "url": url,
            "time": time.time(),
            "robots": robot,
            "status": "interrupted",
        }
        log.append(entry)
        self.record()
        try:
            addresses = socket.getaddrinfo(host(url), 443, type=socket.SOCK_STREAM)
            if not addresses or any(
                not ipaddress.ip_address(a[4][0]).is_global for a in addresses
            ):
                raise ValueError("nonpublic")
            entry["time"] = time.time()
            self.record()
            with self.session.get(
                url, timeout=(5, 12), allow_redirects=False, stream=True
            ) as res:
                entry["status"] = res.status_code
                if res.status_code in REDIRECTS:
                    return res.status_code, clean(
                        urljoin(url, res.headers.get("Location", "")), self.domain
                    )
                if res.status_code != 200:
                    return res.status_code, None
                kind = res.headers.get("Content-Type", "").lower()
                if kind and not any(t in kind for t in ("text/", "xhtml")):
                    return "unsupported", None
                data = bytearray()
                for part in res.iter_content(65536):
                    data.extend(part)
                    if len(data) > 4_000_000:
                        return "oversize", None
                enc = res.encoding if "charset" in kind else "utf-8-sig"
                return 200, data.decode(enc or "utf8", "replace")
        except (OSError, ValueError, requests.RequestException, LookupError) as exc:
            entry["status"] = type(exc).__name__
            return entry["status"], None
        finally:
            self.record()

    def robot(self, origin):
        policies = self.data["robots"]
        if origin in self.rules:
            return self.rules[origin]
        url = origin + "/robots.txt"
        trail = set()
        while url and url not in trail and len(trail) < 6:
            trail.add(url)
            if url not in policies:
                status, raw = self.request(url, True)
                policies[url] = [status, raw]
                self.record()
            status, raw = policies[url]
            if status in REDIRECTS:
                url = raw
                continue
            if status in (404, 410):
                raw = ""
            elif status != 200 or re.search(
                r"<(?:html|!doctype html)\b", raw[:1000], re.IGNORECASE
            ):
                return None
            rules = Protego.parse(raw)
            delay = rules.crawl_delay(AGENT) or 0
            rate = rules.request_rate(AGENT)
            if rate and rate.requests:
                delay = max(delay, rate.seconds / rate.requests)
            self.data["delay"] = max(self.data["delay"], delay + 0.1)
            self.rules[origin] = rules
            return rules
        return None

    def page(self, url):
        rules = self.robot("https://" + host(url))
        if rules is None or not rules.can_fetch(url, AGENT):
            self.data["skips"][url] = (
                "robots unavailable" if rules is None else "robots disallow"
            )
            self.record()
            return
        page = {
            "url": url,
            "result": "interrupted",
            "date": datetime.now(NY).date().isoformat(),
        }
        self.data["pages"].append(page)
        code, body = self.request(url)
        page["result"] = str(code)
        if code in REDIRECTS and body:
            page["redirect"] = body
        if code == 200:
            page.update(parse(body, url, self.domain))
        self.record()

    def choices(self):
        urls = {}
        for row in self.rows:
            url = row["website"]
            target = clean(url if "://" in url else "https://" + url, self.domain)
            if target:
                urls.setdefault(target, 96 if urlsplit(target).path != "/" else 92)
                urls.setdefault("https://" + host(target) + "/", 72)
        for page in self.data["pages"]:
            if dest := page.get("redirect"):
                urls[dest] = 120
            for dest, label in page.get("links", {}).items():
                weight = score(dest, label, self.domain)
                if weight > 0:
                    urls[dest] = max(urls.get(dest, 0), weight)
        done = {p["url"] for p in self.data["pages"]} | set(self.data["skips"])
        return sorted(
            [url for url in urls if url not in done],
            key=lambda u: (-urls[u], len(u), u),
        )

    def run(self, limit, manual=()):
        # Recheck policies before any new requests when resuming on a later day.
        today = datetime.now(NY).date().isoformat()
        if self.data["log"]:
            last_day = (
                datetime.fromtimestamp(self.data["log"][-1]["time"], NY)
                .date()
                .isoformat()
            )
            if last_day != today:
                self.data.setdefault("policy_history", {}).setdefault(
                    last_day, self.data["robots"]
                )
                self.data["robots"] = {}
        if self.domain in SKIP:
            self.data["excluded"] = True
        else:
            while len(self.data["pages"]) < min(limit, LIMIT):
                if any(
                    p["result"] in ("429", "blocked", "403", "401")
                    for p in self.data["pages"]
                ):
                    break
                options = self.choices()
                if manual:
                    done = {p["url"] for p in self.data["pages"]} | set(
                        self.data["skips"]
                    )
                    options = [u for u in manual if u not in done]
                if not options or len(self.data["skips"]) >= 12:
                    break
                url = options[0]
                if clean(url, self.domain) != url:
                    raise ValueError("Invalid or off-site URL")
                self.page(url)
                if self.data["pages"] and self.data["pages"][-1]["result"] in (
                    "429",
                    "blocked",
                ):
                    break
        self.record()
        return {
            "pages": len(self.data["pages"]),
            "ok": sum(p["result"] == "ok" for p in self.data["pages"]),
            "skipped": len(self.data["skips"]),
            "limit": limit,
        }


def groups():
    result = defaultdict(list)
    for r in load(D / "input.json"):
        result[site(r["website"])].append(r)
    return result


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--limit", type=int, choices=range(1, LIMIT + 1), default=3)
    parser.add_argument("--domain", action="append")
    parser.add_argument("--url", action="append")
    parser.add_argument(
        "--plan",
        help="Local JSON file in data/enrich mapping site keys to selected URLs",
    )
    args = parser.parse_args()
    sites = groups()
    if not SEEDS <= sites.keys():
        parser.error("missing an event seed site in the current input")
    if args.url and len(args.domain or []) != 1:
        parser.error("--url needs exactly one --domain")
    done = load(STATE)["completed"]
    plan = load(D / args.plan) if args.plan else {}
    if (set(plan) | set(args.domain or [])) - sites.keys():
        parser.error("Only known sites may be selected")
    todo = (
        args.domain
        or list(plan)
        or [
            d
            for d in sites
            if done.get(d, {}).get("limit", 0) < args.limit
            or "error" in done.get(d, {})
        ]
    )
    todo = sorted(set(todo), key=lambda d: (d not in SEEDS, d))

    def work(domain):
        try:
            summary = Site(domain, sites[domain]).run(
                args.limit, args.url or plan.get(domain, ())
            )
        except (
            OSError,
            ValueError,
            RuntimeError,
            TypeError,
            KeyError,
            requests.RequestException,
        ) as exc:
            summary = {"error": type(exc).__name__ + ": " + str(exc)[:130]}
        with LOCK:
            state = load(STATE)
            state["completed"][domain] = summary
            state.update(
                stage="crawl",
                updated=datetime.now(NY).isoformat(),
                next_step="Resume crawl.py, inspect evidence and validate",
            )
            write(STATE, state)
            print(len(state["completed"]), domain, summary, flush=True)

    with ThreadPoolExecutor(max_workers=10) as executor:
        list(executor.map(work, todo))
    if any("error" in result for result in load(STATE)["completed"].values()):
        raise SystemExit("Check progress.json for incomplete site runs")


if __name__ == "__main__":
    main()
