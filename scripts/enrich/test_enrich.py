"""Offline tests. No working cache or network is required."""

import unittest
from datetime import datetime
from unittest.mock import Mock

from common import NY
from crawl import Site, clean, parse
from review import extract, schedule
from validate import check_event, check_week, local_time


class EnrichTests(unittest.TestCase):
    def setUp(self):
        self.row = {"id": "p", "website": "https://www.example.org/"}
        self.runner = Site("example.org", [self.row])
        self.runner.data = {
            "pages": [],
            "robots": {},
            "log": [],
            "skips": {},
            "delay": 1.1,
        }
        self.runner.record = Mock()
        self.runner.request = Mock(side_effect=AssertionError("unexpected request"))

    def test_filter(self):
        for url in (
            "https://www.instagram.com/tea",
            "https://www.example.org/login",
            "https://example.org@elsewhere.com/",
        ):
            self.assertIsNone(clean(url, "example.org"))
        self.assertEqual(
            clean("http://example.org/hours?utm_medium=social", "example.org"),
            "https://example.org/hours",
        )

    def test_robots_block(self):
        self.runner.request = Mock(
            return_value=(200, "User-agent: *\nDisallow: /private\nCrawl-delay: 9")
        )
        self.runner.page("https://www.example.org/private")
        self.assertFalse(self.runner.data["pages"])
        self.assertEqual(self.runner.request.call_count, 1)
        self.assertGreaterEqual(self.runner.data["delay"], 9)

    def test_no_policy(self):
        self.runner.request = Mock(return_value=(503, None))
        self.runner.run(3)
        self.assertFalse(self.runner.data["pages"])
        self.assertEqual(self.runner.request.call_count, 1)

    def test_resume_counts_redirects_and_stops_at_five(self):
        urls = [f"https://www.example.org/{i}" for i in range(8)]

        def fetch(url, robot=False):
            if robot:
                return (404, None)
            return (301, urls[1]) if url == urls[0] else (200, "<p>Calendar</p>")

        self.runner.request = Mock(side_effect=fetch)
        self.runner.run(3, urls)
        self.runner.run(5, urls)
        self.runner.run(5, urls)
        self.assertEqual([p["url"] for p in self.runner.data["pages"]], urls[:5])
        self.assertEqual(self.runner.request.call_count, 6)

    def test_interval_and_unknown_days(self):
        week = schedule("1*- 5*11-14,18-21 1*11-0")
        check_week(week)
        self.assertEqual(week["mon"], [])
        self.assertEqual(week["tue"][1], ["18:00", "21:00"])
        self.assertIsNone(schedule("?"))
        with self.assertRaises(ValueError):
            check_week(schedule("7*10-14,13-19"))

    def test_anchors_select_the_right_branch(self):
        url = self.row["website"]
        page = parse(
            "<p>Store A Daily 9-5</p><p>Store B Daily 9-6</p>", url, "example.org"
        )
        page.update(date="2026-12-12", url=url)
        cache = {"pages": [page]}
        result = extract(
            self.row,
            cache,
            ["0", "Store B >> Daily 9-6", "", "?", "0.6", ""],
            page["date"],
        )
        self.assertEqual(result["hours_text"], "Daily 9-6")
        with self.assertRaises(ValueError):
            extract(
                self.row,
                cache,
                ["0", "Store C >> Daily 9-6", "", "?", "0.6", ""],
                page["date"],
            )

    def test_bad_dates(self):
        with self.assertRaises(ValueError):
            local_time("2026-12-15T11:00:00-04:00")
        now = datetime(2026, 12, 12, 10, tzinfo=NY)
        event = {
            "title": "Test",
            "starts_at": "",
            "ends_at": None,
            "venue_name": "Test",
            "address": "1 Main St",
            "source_id": None,
            "summary": "A test",
            "why_go_draft": "Test",
            "icon": "other",
            "price": None,
            "url": "https://example.org/test",
            "checked_at": "2026-12-12",
            "confidence": 0.5,
        }
        for ts in ("2026-12-12T09:00-05:00", "2027-03-13T11:00-05:00"):
            event["starts_at"] = ts
            with self.assertRaises(ValueError):
                check_event(event, {}, now)
        event["starts_at"] = "2026-12-13T10:00-05:00"
        check_event(event, {}, now)


if __name__ == "__main__":
    unittest.main()
