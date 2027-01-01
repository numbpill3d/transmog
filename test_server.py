import json
import unittest
from unittest.mock import patch

from server import decode_html, Page, domain, period, ROOT


class ArchiveTests(unittest.TestCase):
    def test_legacy_html(self):
        raw = b'<meta content="text/html; charset=ISO-8859-1"><title>Caf\xe9</title>'
        self.assertIn("Café", decode_html(raw))

    def test_unknown_encoding(self):
        self.assertIn("東京", decode_html('<meta charset="unknown">東京'.encode()))

    def test_domain(self):
        self.assertEqual(domain("WWW.Example.com"), "example.com")
        for bad in ("localhost", "127.0.0.1", "a.com/?", "a.com@b.com"):
            with self.assertRaises(ValueError):
                domain(bad)

    def test_analysis(self):
        page = Page("https://www.example.org/").analyze("""
            <title>Example &amp; Co</title>
            <a href="blog/">Blog</a><a href="https://external.org/">More</a>
            <script src="/jquery.js"></script><style>body {color:#111111}</style>
        """)
        self.assertEqual(page["title"], "Example & Co")
        self.assertEqual(page["pages"], ["/blog/"])
        self.assertEqual(page["related"], ["external.org"])
        self.assertIn("jQuery", page["tech"])
        self.assertEqual(page["colors"], ["#111111"])

    def test_sampling(self):
        row = dict(statusCode=200, originalURL="http://example.org/", tstamp="20100203040506")
        records = [dict(row, statusCode=301), row, row, dict(row, originalURL="https://other.org/")]
        with patch("server.read", return_value=json.dumps(dict(response_items=records))):
            self.assertEqual(period(("example.org", 2010)), [[row["tstamp"], row["originalURL"]]])

    def test_saved_images(self):
        for captures in json.loads((ROOT / "examples.json").read_text()).values():
            for (stamp, _), page in captures:
                self.assertTrue(page)
                self.assertEqual((ROOT / (stamp + ".webp")).read_bytes()[8:12], b"WEBP")
