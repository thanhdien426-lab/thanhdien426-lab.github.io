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


class M(unittest.TestCase):
    def test_movers(self):
        days = [{"AAA": 30e9, "BBB": 10e9}] + [{"AAA": 10e9, "BBB": 10e9}] * 19
        self.assertEqual(f.unusual(days, {"AAA": -5})[0], ["AAA", -5, 30.0, 3.0])
        t = f.top_net([{"code": "AAA", "netVal": 2e9}, {"code": "BBB", "netVal": -3e9}])
        self.assertEqual((t["mua"], t["ban"], t["tong"]), ([["AAA", 2.0]], [["BBB", 3.0]], -1.0))

    def test_funds(self):
        s = f.roll_funds({}, {"Q": ("2026-11", {"AAA": 100000})})
        self.assertEqual(f.fund_table(s, {"AAA": 20000})["ds"], [["AAA", 1, 2]])
        f.roll_funds(s, {"Q": ("2026-12", {"AAA": 200000})})
        self.assertEqual(f.fund_table(s, {"AAA": 20000})["ds"], [["AAA", 2, 1]])

    def test_sessions(self):
        d = ["2026-12-29", "2026-12-28", "2026-12-22", "2026-12-21", "2026-11-27"]
        self.assertEqual(f.pick_sessions(d), ("2026-12-29", "2026-12-28", "2026-12-22", "2026-11-27"))

    def test_build(self):
        p = [[{"code": "AAA", "close": v, "adClose": v}] for v in (11, 10, 10, 22)]
        n = [{"tagCodes": "AAA", "newsTitle": "AAA: Tin", "newsDate": "2026-12-29", "newsSource": s,
              "newsType": "legal", "newsUrl": "https://x.vn"} for s in ("HOSE", "BLOG")]
        e = [{"code": "AAA", "type": t, "effectiveDate": "2026-12-30"} for t in ("DIVIDEND", "control", "LISTED")]
        r = f.build_stocks(p, [[{"code": "AAA", "netVal": 2e9}], [{"code": "AAA", "netVal": -5e9}]], [], e, n, "2026-12-29")["AAA"]
        self.assertEqual(r["q"], [11000, 10.0, 10.0, -50.0])
        self.assertEqual(r["nn"], [2.0, -3.0])
        self.assertEqual((len(r["sk"]), len(r["cb"]), len(r["tb"]), r["tb"][0][2]), (1, 1, 1, "Tin"))


if __name__ == "__main__":
    unittest.main()
