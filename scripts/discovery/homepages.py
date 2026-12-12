"""Read one HTTPS homepage per manually approved host. Never follow redirects."""

import ipaddress
import json
import socket
import sys
import time
from html.parser import HTMLParser
from urllib.parse import urlsplit

import requests
from review import OUT, D, progress, read, source


class Meta(HTMLParser):
    def __init__(self):
        super().__init__()
        self.title = ""
        self.desc = ""
        self.active = False

    def handle_starttag(self, tag, attrs):
        if tag == "title":
            self.active = True
        if tag == "meta":
            a = dict(attrs)
            if (a.get("name") or "").lower() == "description":
                self.desc = a.get("content") or ""

    def handle_endtag(self, tag):
        if tag == "title":
            self.active = False

    def handle_data(self, text):
        if self.active:
            self.title += text


def get(host):
    try:
        addresses = socket.getaddrinfo(host, 443)
        if any(not ipaddress.ip_address(a[4][0]).is_global for a in addresses):
            return {"status": "nonpublic"}
        with requests.get(
            "https://" + host + "/",
            headers={"User-Agent": "FindingJapanNYC/1.0 (homepage metadata)"},
            allow_redirects=False,
            timeout=(4, 6),
            stream=True,
        ) as resp:
            result = {"status": resp.status_code}
            if resp.status_code == 200 and "html" in resp.headers.get(
                "Content-Type", ""
            ):
                html = resp.raw.read(262144, decode_content=True)
                p = Meta()
                p.feed(html.decode("utf-8", "replace"))
                result.update(
                    title=" ".join(p.title.split())[:120],
                    description=" ".join(p.desc.split())[:320],
                )
            return result
    except (OSError, ValueError, requests.RequestException) as exc:
        return {"status": type(exc).__name__}


def pending():
    for n in progress["batches"]:
        for r in read(OUT / f"batch_{n:04}.jsonl"):
            if 0.5 <= r["confidence"] <= 0.8:
                yield r["id"]


if __name__ == "__main__":
    allowed = set(sys.argv[1:])
    path = D / "homepage_cache.json"
    cache = json.loads(path.read_text(encoding="utf8")) if path.exists() else {}

    def persist():
        tmp = path.with_suffix(".tmp")
        tmp.write_text(json.dumps(cache, ensure_ascii=False), encoding="utf8")
        for i in range(8):
            try:
                tmp.replace(path)
                return
            except PermissionError:
                if i == 7:
                    raise
                time.sleep(0.5)

    data = source()
    for key in pending():
        if key in cache:
            continue
        url = data[key]["website"] or ""
        host = urlsplit(url if "://" in url else "//" + url).hostname
        if not host or host not in allowed:
            print("skipped", host)
            continue
        if any(
            host == s or host.endswith("." + s)
            for s in (
                "google.com",
                "instagram.com",
                "facebook.com",
                "youtube.com",
                "goo.gl",
            )
        ):
            continue
        prior = next((v for v in cache.values() if v["host"] == host), None)
        cache[key] = prior or {"host": host, "status": "started"}
        persist()
        if not prior:
            time.sleep(1)
            cache[key].update(get(host))
            persist()
            print(host, cache[key]["status"], flush=True)
