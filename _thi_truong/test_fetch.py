import unittest
from datetime import date, timedelta
import fetch as f


class T(unittest.TestCase):
    def pts(self, vals):
        d0 = date(2026, 12, 29) - timedelta(days=len(vals) - 1)
        return [((d0 + timedelta(days=i)).isoformat(), v) for i, v in enumerate(vals)]

    def test_summary(self):
        s = f.summarize(self.pts([100.0] * 60 + [110.0]), "x")
        self.assertEqual((s["d1"], s["m1"], s["y1"]), (10.0, 10.0, None))
        self.assertEqual(s["ma50"], 100.2)

    def test_rate_uses_points(self):
        self.assertEqual(f.summarize(self.pts([4.0, 4.25]), "x", True)["d1"], 0.25)

    def test_light(self):
        up, down = f.high_good(1, -1), f.low_good(-1, 1)
        self.assertEqual(f.light([(2, up, "a{}"), (2, up, "b{}")])["mau"], "xanh")
        self.assertEqual(f.light([(2, down, "a{}"), (2, down, "b{}")])["mau"], "do")
        self.assertEqual(f.light([(2, up, "a{}"), (2, down, "b{}")])["mau"], "vang")
        self.assertIsNone(f.light([(2, up, "a{}"), (None, up, "b{}")])["mau"])

    def test_news(self):
        raw = ("<rss><channel><item><title>Fed tăng lãi suất</title><link>https://a.vn/1</link>"
               "<pubDate>Tue, 29 Dec 2026 19:52:55 +0700</pubDate></item><item><title>x</title>"
               "<link>javascript:alert(1)</link><pubDate>Tue, 29 Dec 2026 19:52:55 +0700</pubDate></item></channel></rss>").encode()
        items = f.parse_feed(raw, "A")
        self.assertEqual(len(items), 1)
        self.assertEqual(f.classify(items[0])["chuDe"], "Fed")

    def test_rules_sorted(self):
        scores = [r[2] for r in f.RULES]
        self.assertEqual(scores, sorted(scores, reverse=True))


if __name__ == "__main__":
    unittest.main()
