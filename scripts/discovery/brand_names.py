"""Exact Wikidata brand matching with explicit provenance."""

import json
import re
import unicodedata
from collections import defaultdict

from area import D


def tokens(text):
    return re.findall(r"[^\W_]+", unicodedata.normalize("NFKC", text or "").casefold())


def key(text):
    words = " ".join(tokens(text))
    return re.sub(r"\b(?:new ?york|n ?y ?c)\b", "", words).replace(" ", "")


def candidates(name, street):
    """Allow an appended house number and street only if verified by this row."""
    yield key(name)
    words = tokens(name)
    address = tokens(street)
    if len(address) < 2 or not address[0][0].isdigit():
        return
    if words[-1:] in (["ny"], ["nyc"]):
        words.pop()
    if words[-len(address) :] == address:
        yield key(" ".join(words[: -len(address)]))
    if address[-1] in {
        "st",
        "street",
        "ave",
        "avenue",
        "rd",
        "road",
        "blvd",
        "boulevard",
    }:
        address.pop()
        if len(address) >= 2 and words[-len(address) :] == address:
            yield key(" ".join(words[: -len(address)]))


class BrandIndex:
    def __init__(self, cache):
        self.ids = {qid for qid, ok in cache["checked"].items() if ok}
        self.by_name = defaultdict(set)
        for qid, names in cache["brands"].items():
            self.ids.add(qid)
            for text in names["labels"] + names["aliases"]:
                if normalized := key(text):
                    self.by_name[normalized].add(qid)

    @classmethod
    def load(cls):
        return cls(json.loads((D / "jp_brands.json").read_text(encoding="utf8")))

    def match(self, name, street):
        matches = set()
        for variant in candidates(name, street):
            matches.update(self.by_name.get(variant, ()))
        return sorted(matches)
