"""Offline regression tests for discovery name matching."""

import unittest

from brand_names import BrandIndex


class BrandNames(unittest.TestCase):
    def setUp(self):
        self.index = BrandIndex(
            {
                "checked": {"Q1": True, "Q2": False},
                "brands": {
                    "Q3": {"labels": ["Book Off"], "aliases": ["ブックオフ"]},
                    "Q4": {"labels": ["Straße"], "aliases": ["Test Shop", "NYC"]},
                },
            }
        )

    def test_id_cache(self):
        self.assertEqual(self.index.ids, {"Q1", "Q3", "Q4"})

    def test_exact_names_and_aliases(self):
        for name in (
            "BOOK-OFF New York",
            "New York / Book.Off",
            "Bookoff NYC",
            "ﾌﾞｯｸｵﾌ",
        ):
            with self.subTest(name=name):
                self.assertEqual(self.index.match(name, None), ["Q3"])
        self.assertEqual(self.index.match("STRASSE", None), ["Q4"])
        self.assertEqual(self.index.match("TEST_SHOP N.Y.C.", None), ["Q4"])

    def test_verified_street_suffix(self):
        self.assertEqual(
            self.index.match("BookOff 49 W 45th NY", "49 W 45th St"), ["Q3"]
        )
        self.assertEqual(self.index.match("Test Shop 90 Main St", "90 Main St"), ["Q4"])
        self.assertFalse(self.index.match("BookOff 49 W 45th NY", "50 W 45th St"))

    def test_no_substring_or_empty_matches(self):
        for name in (
            "",
            None,
            "NYC",
            "New York",
            "Book Office",
            "BookOff unrelated",
            "Test Shopper",
        ):
            with self.subTest(name=name):
                self.assertFalse(self.index.match(name, None))


if __name__ == "__main__":
    unittest.main()
