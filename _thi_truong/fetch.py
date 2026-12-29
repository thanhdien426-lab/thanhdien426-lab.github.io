"""Lấy dữ liệu cho trang Bản tin đầu tư, ghi ra data.js. Chỉ dùng thư viện có sẵn của Python.

Nguyên tắc: nguồn nào lỗi thì để trống và in dòng LOI, không tự điền số.
"""
import csv, email.utils, html, io, json, re, sys, time, urllib.parse, urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

HERE = Path(__file__).parent
OUT = HERE.parent / "thi-truong" / "data.js"  # thư mục được xuất bản lên web
MA_OUT = HERE.parent / "thi-truong" / "ma.js"
FUND_STATE = HERE / "quy.json"
VN = timezone(timedelta(hours=7))
BROWSER = "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"
VND = "https://api-finfo.vndirect.com.vn/v4/"


def get(url, ua=BROWSER, tries=3):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": ua, "Accept": "*/*"})
            with urllib.request.urlopen(req, timeout=20) as r:
                return r.read()
        except Exception:
            if i == tries - 1:
                raise
            time.sleep(2 * (i + 1))


def get_json(url):
    return json.loads(get(url))


# ---------- tính toán ----------
def pct(new, old):
    return round((new / old - 1) * 100, 2) if old else None


def value_before(points, days):
    """Giá trị ở phiên gần nhất cách phiên cuối ít nhất `days` ngày; None nếu chuỗi không đủ dài."""
    target = (date.fromisoformat(points[-1][0]) - timedelta(days=days)).isoformat()
    old = [v for d, v in points if d <= target]
    return old[-1] if old else None


def thin(points, n):
    if len(points) <= n:
        return points
    step = (len(points) - 1) / (n - 1)
    return [points[round(i * step)] for i in range(n)]


def summarize(points, source, diff=False):
    """points: [(ngày ISO, giá trị)] tăng dần. diff=True: lãi suất, so bằng điểm phần trăm."""
    if len(points) < 2:
        raise ValueError("chuỗi quá ngắn")
    last = points[-1][1]
    change = (lambda old: None if old is None else round(last - old, 2)) if diff else \
             (lambda old: None if old is None else pct(last, old))
    month_ago = (date.fromisoformat(points[-1][0]) - timedelta(days=31)).isoformat()
    closes = [v for _, v in points]
    return {
        "gia": last, "ngay": points[-1][0], "nguon": source, "diff": diff,
        "d1": change(points[-2][1]), "w1": change(value_before(points, 7)),
        "m1": change(value_before(points, 30)), "y1": change(value_before(points, 360)),
        "ma50": round(sum(closes[-50:]) / 50, 2) if len(closes) >= 50 else None,
        "chuoi1t": [p for p in points if p[0] >= month_ago],
        "chuoi1n": thin(points, 60),
    }


# ---------- từng nguồn ----------
def yahoo(symbol, diff=False):
    q = urllib.parse.quote(symbol)
    r = get_json(f"https://query1.finance.yahoo.com/v8/finance/chart/{q}?range=13mo&interval=1d")["chart"]["result"][0]
    offset = r["meta"].get("gmtoffset", 0)
    days = {}
    for t, c in zip(r["timestamp"], r["indicators"]["quote"][0]["close"]):
        if c is not None:
            days[datetime.fromtimestamp(t + offset, timezone.utc).date().isoformat()] = round(c, 4)
    return summarize(sorted(days.items()), "Yahoo Finance", diff)


def crypto(coin, symbol):
    """Lịch sử từ Yahoo; giá và mức đổi 24 giờ từ CoinGecko nếu lấy được."""
    out = yahoo(symbol)
    out["nhan_d1"] = "so với hôm trước"
    try:
        r = get_json(f"https://api.coingecko.com/api/v3/simple/price?ids={coin}&vs_currencies=usd"
                     "&include_24hr_change=true&include_last_updated_at=true")[coin]
        out.update(gia=r["usd"], d1=round(r["usd_24h_change"], 2), nhan_d1="24 giờ", nguon="CoinGecko, Yahoo Finance",
                   ngay=datetime.fromtimestamp(r["last_updated_at"], VN).date().isoformat())
    except Exception as e:
        print(f"LOI  coingecko {coin}: {e} (dùng giá Yahoo)")
    return out


def crypto_total():
    d = get_json("https://api.coingecko.com/api/v3/global")["data"]
    return {"gia": round(d["total_market_cap"]["usd"] / 1e12, 3), "d1": round(d["market_cap_change_percentage_24h_usd"], 2),
            "btc": round(d["market_cap_percentage"]["btc"], 1), "nguon": "CoinGecko",
            "ngay": datetime.fromtimestamp(d["updated_at"], VN).date().isoformat()}


def fred(series, years=2):
    start = (date.today() - timedelta(days=365 * years + 60)).isoformat()
    # FRED treo khi giả làm trình duyệt, nên dùng tên chương trình thật.
    text = get(f"https://fred.stlouisfed.org/graph/fredgraph.csv?id={series}&cosd={start}", ua="Python-urllib/3").decode()
    rows = list(csv.reader(io.StringIO(text)))[1:]
    pts = [(d, float(v)) for d, v in rows if v not in ("", ".")]
    if not pts:
        raise ValueError("không có số")
    return pts


def fed_rate():
    pts = fred("DFEDTARU", 1)
    out = summarize(pts, "FRED", diff=True)
    out["m3"] = round(pts[-1][1] - value_before(pts, 90), 2)
    return out


def us_cpi():
    pts = fred("CPIAUCNS", 2)
    by = dict(pts)
    def yoy(d):
        base = by.get(f"{int(d[:4]) - 1}{d[4:]}")  # có tháng không công bố (10/2025)
        return None if base is None else round(pct(by[d], base), 1)
    now = yoy(pts[-1][0])
    if now is None:
        raise ValueError("thiếu số cùng kỳ năm trước")
    return {"gia": now, "truoc": yoy(pts[-2][0]), "ngay": pts[-1][0][:7], "nguon": "FRED (BLS)"}


def us_gdp():
    pts = fred("A191RL1Q225SBEA", 2)
    d = pts[-1][0]
    return {"gia": pts[-1][1], "truoc": pts[-2][1], "ngay": f"quý {(int(d[5:7]) + 2) // 3}/{d[:4]}", "nguon": "FRED (BEA)"}


def vnindex():
    rows = get_json(VND + "vnmarket_prices?q=code:VNINDEX&size=280&sort=date:desc")["data"]
    out = summarize([(r["date"], r["close"]) for r in reversed(rows)], "VNDIRECT")
    r = rows[0]
    out.update(d1=round(r["pctChange"], 2), diem=r["change"], gtgd=round(r["accumulatedVal"] / 1e9),
               tang=int(r["advances"]), giam=int(r["declines"]), dung=int(r["noChange"]),
               gtgd20=round(sum(x["accumulatedVal"] for x in rows[:20]) / 20 / 1e9))
    return out


def vn30():
    rows = get_json(VND + "vnmarket_prices?q=code:VN30&size=280&sort=date:desc")["data"]
    out = summarize([(r["date"], r["close"]) for r in reversed(rows)], "VNDIRECT")
    out["d1"] = round(rows[0]["pctChange"], 2)
    return out


def vn_foreign():
    rows = get_json(VND + "foreigns?q=code:STOCK_HOSE&size=20&sort=tradingDate:desc")["data"]
    net = [round(r["netVal"] / 1e9) for r in rows]
    return {"gia": net[0], "p5": sum(net[:5]), "p20": sum(net), "ngay": rows[0]["tradingDate"], "nguon": "VNDIRECT",
            "chuoi": [[r["tradingDate"], n] for r, n in zip(rows, net)][::-1]}


SECTORS = {"VNFIN": "Tài chính", "VNREAL": "Bất động sản", "VNIT": "Công nghệ", "VNENE": "Năng lượng",
           "VNMAT": "Nguyên vật liệu", "VNIND": "Công nghiệp", "VNCONS": "Hàng thiết yếu",
           "VNCOND": "Hàng không thiết yếu", "VNHEAL": "Y tế", "VNUTI": "Tiện ích"}


def last_session():
    return get_json(VND + "vnmarket_prices?q=code:VNINDEX&size=1&sort=date:desc")["data"][0]["date"]


def vn_sectors():
    d = last_session()
    rows = get_json(VND + f"vnmarket_prices?q=date:{d}&size=100")["data"]
    ds = [[SECTORS[r["code"]], round(r["pctChange"], 2)] for r in rows if r["code"] in SECTORS]
    if not ds:
        raise ValueError("không có chỉ số ngành")
    return {"ds": sorted(ds, key=lambda x: -x[1]), "ngay": d, "nguon": "VNDIRECT"}


def pick_sessions(dates):
    """dates: các phiên, mới nhất trước. Trả (phiên cuối, phiên trước, mốc 1 tuần, mốc 1 tháng)."""
    def before(days):
        target = (date.fromisoformat(dates[0]) - timedelta(days=days)).isoformat()
        return next(d for d in dates if d <= target)
    return dates[0], dates[1], before(7), before(30)


ALERTS = {"nomargin", "control", "halt", "suspend", "noticed", "alert"}
RIGHTS = {"DIVIDEND", "STOCKDIV", "KINDDIV", "ISSUE", "MEETING", "meetingRight", "POLL", "ADPAYDATE"}
OFFICIAL = {"HOSE", "HNX", "UPCOM", "VSD"}  # công bố thông tin chính thức


def build_stocks(prices, foreign, recs, events, news_rows, today):
    """Gộp mọi thứ theo mã. prices: 4 danh sách dòng giá (cuối, trước, 1 tuần, 1 tháng)."""
    last, prev, week, month = [{r["code"]: r for r in rows} for rows in prices]
    out = {}
    for code, r in last.items():
        def change(old, code=code, r=r):
            o = old.get(code)
            return pct(r["adClose"], o["adClose"]) if o and o.get("adClose") else None
        out[code] = {"q": [round(r["close"] * 1000), change(prev), change(week), change(month)]}
    for i, rows in enumerate(foreign):  # phiên mới nhất trước
        for r in rows:
            if r["code"] in out:
                nn = out[r["code"]].setdefault("nn", [0, 0])
                if i == 0:
                    nn[0] = round(r["netVal"] / 1e9, 1)
                nn[1] = round(nn[1] + r["netVal"] / 1e9, 1)

    def add(code, key, row, limit):
        if code in out:
            lst = out[code].setdefault(key, [])
            if len(lst) < limit:
                lst.append(row)

    for r in sorted(recs, key=lambda r: r["reportDate"], reverse=True):
        if r.get("targetPrice"):
            add(r["code"], "kn", [r["reportDate"], r.get("firm"), r.get("type"), round(r["targetPrice"] * 1000),
                                  round(r["reportPrice"] * 1000) if r.get("reportPrice") else None], 6)
    since = (date.fromisoformat(today) - timedelta(days=90)).isoformat()
    soon = (date.fromisoformat(today) - timedelta(days=30)).isoformat()
    later = (date.fromisoformat(today) + timedelta(days=150)).isoformat()
    for e in sorted(events, key=lambda e: e.get("effectiveDate") or "", reverse=True):
        d = e.get("effectiveDate") or ""
        row = [d, e.get("type"), e.get("typeDesc"), (e.get("note") or "")[:200]]
        if e.get("type") in RIGHTS and soon <= d <= later:
            add(e.get("code"), "sk", row, 4)
        elif e.get("type") in ALERTS and since <= d <= later:
            add(e.get("code"), "cb", row, 2)
    for n in news_rows:  # đã sắp mới nhất trước
        url = n.get("newsUrl") or ""
        if n.get("newsSource") not in OFFICIAL or n.get("newsType") in ("etf", "bond") or not url.startswith("http"):
            continue
        for code in (n.get("tagCodes") or "").split(","):
            title = re.sub(rf"^\s*{re.escape(code)}\s*:\s*", "", " ".join((n.get("newsTitle") or "").split()))
            add(code, "tb", [n["newsDate"], n.get("newsType"), title[:220], url, n.get("newsSource")], 4)
    return out


def unusual(days, pct_today, n=6):
    """days: {mã: giá trị khớp lệnh} của 20 phiên, mới nhất trước. Trong 40 mã HOSE thanh khoản nhất,
    lấy mã có giá trị hôm nay cao nhất so với trung bình 19 phiên trước."""
    rows = []
    for code, v in sorted(days[0].items(), key=lambda x: -x[1])[:40]:
        past = [d[code] for d in days[1:] if d.get(code)]
        if len(past) >= 10:
            avg = sum(past) / len(past)
            rows.append([code, round(pct_today.get(code, 0), 2), round(v / 1e9, 1), round(v / avg, 1)])
    return sorted(rows, key=lambda r: -r[3])[:n]


def top_net(rows, n=5):
    """rows: [{code, netVal}] -> mua ròng và bán ròng lớn nhất, đơn vị tỷ đồng."""
    vals = [(r["code"], r["netVal"] / 1e9) for r in rows if r.get("netVal") and len(r["code"]) == 3]
    buy = sorted((x for x in vals if x[1] > 0), key=lambda x: -x[1])[:n]
    sell = sorted((x for x in vals if x[1] < 0), key=lambda x: x[1])[:n]
    return {"mua": [[c, round(v, 1)] for c, v in buy], "ban": [[c, round(-v, 1)] for c, v in sell],
            "tong": round(sum(v for _, v in vals), 1)}


def movers(dates, foreign_today):
    price = lambda d: get_json(VND + f"stock_prices?q=date:{d}~type:STOCK~floor:HOSE&size=1000&fields=code,nmValue,pctChange")["data"]
    with ThreadPoolExecutor(5) as ex:
        sessions = list(ex.map(price, dates[:20]))
    days = [{r["code"]: r["nmValue"] for r in s} for s in sessions]
    prop = get_json(VND + f"proprietary_trading?q=date:{dates[0]}~type:STOCK~floor:HOSE&size=1000")["data"]
    return {"dot": unusual(days, {r["code"]: r["pctChange"] for r in sessions[0]}),
            "ngoai": top_net([r for r in foreign_today if r.get("floor") == "HOSE"]),
            "tuDoanh": top_net(prop) if prop else None}


def roll_funds(state, current):
    """Giữ kỳ hiện tại và kỳ trước của từng quỹ. current: {quỹ: (kỳ 'YYYY-MM', {mã: số cổ phiếu})}."""
    for fund, (ky, holds) in current.items():
        old = state.get(fund)
        if not old:
            state[fund] = {"ky": ky, "nay": holds}
        elif ky > old["ky"]:
            state[fund] = {"ky": ky, "nay": holds, "kyTruoc": old["ky"], "truoc": old["nay"]}
        elif ky == old["ky"]:
            old["nay"] = holds
    return state


def fund_table(state, prices, n=6):
    """Có hai kỳ: ước tính mua/bán ròng = chênh số cổ phiếu x giá hiện tại. Chưa có: mã nhiều quỹ nắm nhất."""
    latest = max(s["ky"] for s in state.values())
    cur = {f: s for f, s in state.items() if s["ky"] == latest}
    both = {f: s for f, s in cur.items() if s.get("truoc")}
    if len(both) * 2 >= len(cur):
        net = {}
        for s in both.values():
            for code in set(s["nay"]) & set(s["truoc"]):  # mã vào/ra top 10 thì không đo được
                diff = s["nay"][code] - s["truoc"][code]
                if diff and code in prices:
                    v = net.setdefault(code, [0, 0, 0])
                    v[0] += diff * prices[code] / 1e9
                    v[1 if diff > 0 else 2] += 1
        rows = [[c, round(v[0]), v[1] if v[0] > 0 else v[2]] for c, v in net.items() if round(v[0])]
        rows.sort(key=lambda r: -r[1])
        return {"kieu": "rong", "ds": rows[:3] + [r for r in rows[-3:] if r[1] < 0], "ky": latest, "soQuy": len(both)}
    held = {}
    for s in cur.values():
        for code, vol in s["nay"].items():
            h = held.setdefault(code, [0, 0])
            h[0] += 1
            h[1] += vol * prices.get(code, 0) / 1e9
    rows = sorted(([c, h[0], round(h[1])] for c, h in held.items()), key=lambda r: (-r[1], -r[2]))
    return {"kieu": "nam", "ds": rows[:n], "ky": latest, "soQuy": len(cur)}


def funds():
    body = {"types": ["NEW_FUND", "TRADING_FUND"], "issuerIds": [], "sortOrder": "DESC", "sortField": "navTo6Months",
            "page": 1, "pageSize": 200, "isIpo": False, "fundAssetTypes": ["STOCK", "BALANCED"],
            "bondRemainPeriods": [], "searchField": ""}
    req = urllib.request.Request("https://api.fmarket.vn/res/products/filter", data=json.dumps(body).encode(),
                                 headers={"Content-Type": "application/json", "User-Agent": BROWSER})
    with urllib.request.urlopen(req, timeout=30) as r:
        ids = [x["id"] for x in json.load(r)["data"]["rows"]]

    def one(i):
        d = get_json(f"https://api.fmarket.vn/res/products/{i}")["data"]
        tops = [h for h in d.get("productTopHoldingList") or [] if h.get("type") == "STOCK" and h.get("volume")]
        if not tops:
            return None
        # Bản cập nhật đầu tháng là báo cáo của tháng trước.
        upd = datetime.fromtimestamp(max(h["updateAt"] for h in tops) / 1000, VN).date()
        ky = (upd.replace(day=1) - timedelta(days=1)).strftime("%Y-%m")
        return d["shortName"], (ky, {h["stockCode"]: h["volume"] for h in tops}), {h["stockCode"]: h["price"] * 1000 for h in tops}

    with ThreadPoolExecutor(5) as ex:
        got = [x for x in ex.map(one, ids) if x]
    if len(got) < 10:
        raise ValueError(f"chỉ đọc được danh mục của {len(got)} quỹ")
    prices = {}
    for _, _, p in got:
        prices.update(p)
    state = json.loads(FUND_STATE.read_text(encoding="utf-8")) if FUND_STATE.exists() else {}
    roll_funds(state, {name: cur for name, cur, _ in got})
    FUND_STATE.write_text(json.dumps(state, ensure_ascii=False, separators=(",", ":"), sort_keys=True), encoding="utf-8")
    out = fund_table(state, prices)
    out.update(gia=out["soQuy"], ngay=out["ky"], nguon="Fmarket")
    return out


def per_stock():
    """Số liệu theo từng mã, ghi ra ma.js. Trang tự lọc theo mã người xem nhập, nên danh mục không lên GitHub."""
    today = datetime.now(VN).date()
    ago = lambda days: (today - timedelta(days=days)).isoformat()
    dates = [r["date"] for r in get_json(VND + "vnmarket_prices?q=code:VNINDEX&size=40&sort=date:desc")["data"]]
    price = lambda d: get_json(VND + f"stock_prices?q=date:{d}~type:STOCK&size=3000&fields=code,close,adClose")["data"]
    prices = [price(d) for d in pick_sessions(dates)]
    if min(len(p) for p in prices) < 300:
        raise ValueError("thiếu giá của một phiên")
    foreign = [get_json(VND + f"foreigns?q=type:STOCK~tradingDate:{d}&size=3000")["data"] for d in dates[:5]]
    recs = get_json(VND + f"recommendations?q=reportDate:gte:{ago(120)}&size=5000&sort=reportDate:desc")["data"]
    events = get_json(VND + f"events?q=locale:VN~disclosureDate:gte:{ago(150)}&size=10000&sort=disclosureDate:desc")["data"]
    news_rows = get_json(VND + f"news?q=newsDate:gte:{ago(14)}~locale:VN&size=6000&sort=newsDate:desc"
                         "&fields=tagCodes,newsTitle,newsDate,newsSource,newsType,newsUrl")["data"]
    stocks = build_stocks(prices, foreign, recs, events, news_rows, today.isoformat())
    MA_OUT.write_text("window.MA=" + json.dumps({"ngay": dates[0], "ds": stocks, "bd": movers(dates, foreign[0])}, ensure_ascii=False,
                                                separators=(",", ":")) + ";\n", encoding="utf-8")
    print(f"     ma.js: {len(stocks)} mã, {len(recs)} khuyến nghị, {len(events)} sự kiện, {len(news_rows)} tin")
    return {"gia": len(stocks), "ngay": dates[0], "nguon": "VNDIRECT, HOSE, HNX"}


def usd_vcb():
    root = ET.fromstring(re.sub(rb"^\s*<!--.*?-->\s*", b"", get("https://portal.vietcombank.com.vn/Usercontrols/TVPortal.TyGia/pXML.aspx"), flags=re.S))
    usd = next(e for e in root.iter("Exrate") if e.get("CurrencyCode") == "USD")
    d = datetime.strptime(root.findtext("DateTime").strip(), "%m/%d/%Y %I:%M:%S %p")
    return {"gia": float(usd.get("Sell").replace(",", "")), "mua": float(usd.get("Buy").replace(",", "")),
            "ngay": d.date().isoformat(), "nguon": "Vietcombank"}


# ---------- tin tức ----------
FEEDS = [("VnExpress", "https://vnexpress.net/rss/kinh-doanh.rss"), ("CafeF", "https://cafef.vn/vi-mo-dau-tu.rss"),
         ("CafeF", "https://cafef.vn/thi-truong-chung-khoan.rss"), ("CafeF", "https://cafef.vn/tai-chinh-quoc-te.rss"),
         ("Vietstock", "https://vietstock.vn/761/kinh-te/vi-mo.rss"), ("Vietstock", "https://vietstock.vn/830/chung-khoan/co-phieu.rss")]

# (mẫu từ khoá, chủ đề, điểm, vì sao đáng chú ý). Câu viết sẵn, không khẳng định chiều tác động của riêng bài đó.
RULES = [
    (r"\bfed\b|fomc|powell|lợi suất trái phiếu mỹ", "Fed", 10, "Lãi suất Mỹ tăng thường làm đô la mạnh lên và dễ khiến vốn ngoại rút; giảm thì ngược lại."),
    (r"ngân hàng nhà nước|nhnn|lãi suất|liên ngân hàng|\bomo\b", "Lãi suất trong nước", 9, "Lãi suất giảm thường hỗ trợ cổ phiếu và người đi vay; tăng thì ngược lại."),
    (r"tỷ giá|giá usd|đồng usd|đồng bạc xanh|đô la mỹ|usd/vnd", "Tỷ giá", 8, "Tỷ giá tăng gây áp lực lên lãi suất và khối ngoại, nhưng có lợi cho nhà xuất khẩu."),
    (r"khối ngoại (mua|bán|gom|xả|rút)|(mua|bán) ròng|nâng hạng|\bftse\b|\bmsci\b", "Dòng vốn ngoại", 8, "Vốn ngoại vào giúp cầu cổ phiếu lớn; rút ra thì gây áp lực, nhất là nhóm vốn hóa lớn."),
    (r"thuế quan|thuế đối ứng|thương chiến|chiến tranh thương mại", "Thuế quan", 8, "Ảnh hưởng trực tiếp tới doanh nghiệp xuất khẩu, khu công nghiệp và cảng biển."),
    (r"\bcpi\b|lạm phát", "Lạm phát", 8, "Lạm phát cao làm ngân hàng trung ương khó giảm lãi suất."),
    (r"\bgdp\b|\bpmi\b|tăng trưởng kinh tế", "Tăng trưởng", 7, "Kinh tế tăng nhanh hơn thường giúp lợi nhuận doanh nghiệp."),
    (r"giá dầu|\bbrent\b|\bopec\b|xăng dầu", "Dầu", 7, "Dầu tăng có lợi cho nhóm dầu khí, bất lợi cho vận tải và lạm phát; giảm thì ngược lại."),
    (r"đầu tư công|cao tốc|giải ngân vốn", "Đầu tư công", 6, "Giải ngân nhanh hỗ trợ nhóm xây dựng, thép, xi măng và đá."),
    (r"tín dụng|nợ xấu", "Tín dụng", 6, "Tín dụng tăng hỗ trợ thu nhập ngân hàng, nhưng cần theo dõi nợ xấu."),
    (r"\bfdi\b|xuất khẩu|xuất nhập khẩu", "Xuất khẩu, FDI", 5, "Liên quan tới khu công nghiệp, cảng biển, dệt may, thủy sản và nguồn ngoại tệ."),
    (r"vn-?index|chứng khoán mỹ|phố wall|dow jones|nasdaq", "Thị trường cổ phiếu", 5, "Cho biết tâm lý chung; nên xem cùng thanh khoản và khối ngoại."),
    (r"bất động sản|nhà ở xã hội", "Bất động sản", 4, "Tác động tới nhóm địa ốc, ngân hàng cho vay mua nhà và vật liệu xây dựng."),
    (r"giá vàng|bitcoin|tiền số", "Vàng, crypto", 4, "Phản ánh nhu cầu trú ẩn và mức chấp nhận rủi ro."),
]


def parse_feed(raw, source):
    items = []
    for it in ET.fromstring(raw.lstrip(b"\xef\xbb\xbf \r\n")).iter("item"):
        title = " ".join(html.unescape(it.findtext("title") or "").split())
        link = (it.findtext("link") or "").strip()
        try:
            when = email.utils.parsedate_to_datetime((it.findtext("pubDate") or "").strip())
        except (TypeError, ValueError):
            continue
        if when.tzinfo is None:
            when = when.replace(tzinfo=VN)
        if title and re.match(r"https?://", link):
            items.append({"tieuDe": title, "link": link, "nguon": source, "luc": when.astimezone(VN).isoformat(timespec="minutes")})
    return items


def classify(item):
    for pattern, topic, score, why in RULES:  # RULES đã xếp theo điểm giảm dần
        if re.search(pattern, item["tieuDe"].lower()):
            return dict(item, chuDe=topic, diem=score, viSao=why)
    return dict(item, chuDe=None, diem=0, viSao=None)


def news(now):
    def one(feed):
        try:
            return parse_feed(get(feed[1]), feed[0])
        except Exception as e:
            print(f"LOI  tin {feed[1]}: {e}")
            return []
    with ThreadPoolExecutor(6) as ex:
        found = [i for lst in ex.map(one, FEEDS) for i in lst]
    oldest, newest = (now - timedelta(hours=36)).isoformat(), (now + timedelta(hours=1)).isoformat()
    seen, items = set(), []
    for i in sorted(found, key=lambda x: x["luc"], reverse=True):
        key = i["tieuDe"].lower()
        if key not in seen and oldest <= i["luc"] <= newest:
            seen.add(key)
            items.append(classify(i))
    if not items:
        raise ValueError("không có tin nào trong 36 giờ")
    top, topics = [], set()
    for i in sorted(items, key=lambda x: -x["diem"]):  # sắp xếp ổn định: cùng điểm thì tin mới đứng trước
        if i["diem"] and i["chuDe"] not in topics:
            topics.add(i["chuDe"])
            top.append(i)
        if len(top) == 3:
            break
    return {"top": top, "ds": items[:150]}


# ---------- đèn tín hiệu ----------
def light(checks):
    """checks: [(giá trị, hàm trả -1/0/1, câu mô tả)]. Cần ít nhất 2 yếu tố có số."""
    known = [(f(v), text.format(v).translate(str.maketrans(",.", ".,"))) for v, f, text in checks if v is not None]  # dấu số kiểu Việt
    if len(known) < 2:
        return {"mau": None, "lyDo": [t for _, t in known]}
    avg = sum(s for s, _ in known) / len(known)
    return {"mau": "xanh" if avg >= 0.5 else "do" if avg <= -0.5 else "vang",
            "lyDo": [("+ " if s > 0 else "− " if s < 0 else "• ") + t for s, t in known]}


def low_good(good, bad):
    return lambda v: 1 if v <= good else -1 if v >= bad else 0


def high_good(good, bad):
    return lambda v: 1 if v >= good else -1 if v <= bad else 0


def lights(d, manual):
    def g(key, field):
        return (d.get(key) or {}).get(field)
    def above(key):
        x = d.get(key) or {}
        return pct(x["gia"], x["ma50"]) if x.get("ma50") else None
    def man(key):
        m = manual.get(key) or {}
        fresh = m.get("hetHan", "") >= datetime.now(VN).date().isoformat()
        return m.get("so") if fresh else None
    return {
        "theGioi": light([(g("dxy", "m1"), low_good(-1, 1), "Đô la (DXY) {:+.1f}% trong 1 tháng"),
                          (g("us10y", "m1"), low_good(-0.15, 0.15), "Lợi suất Mỹ 10 năm {:+.2f} điểm % trong 1 tháng"),
                          (g("vix", "gia"), low_good(18, 25), "VIX (đo mức sợ hãi) {:.1f}")]),
        "vietNam": light([(g("usdvnd", "m1"), low_good(0.2, 0.8), "Tỷ giá USD/VND {:+.1f}% trong 1 tháng"),
                          (man("pmiVN"), high_good(50.5, 49.5), "PMI sản xuất {:.1f}"),
                          (man("lienNganHang"), low_good(4, 6), "Lãi suất liên ngân hàng qua đêm {:.2f}%")]),
        "coPhieu": light([(above("vnindex"), high_good(1, -1), "VN-Index {:+.1f}% so với trung bình 50 phiên"),
                          (g("vnindex", "m1"), high_good(2, -2), "VN-Index {:+.1f}% trong 1 tháng"),
                          (g("khoiNgoai", "p20"), high_good(1000, -1000), "Khối ngoại ròng 20 phiên {:+,.0f} tỷ đồng")]),
        "hangHoa": light([(g("dau", "m1"), low_good(-8, 8), "Dầu Brent {:+.1f}% trong 1 tháng"),
                          (g("dong", "m1"), high_good(3, -3), "Đồng {:+.1f}% trong 1 tháng")]),
        "crypto": light([(above("btc"), high_good(2, -2), "Bitcoin {:+.1f}% so với trung bình 50 ngày"),
                         (g("btc", "m1"), high_good(5, -5), "Bitcoin {:+.1f}% trong 1 tháng")]),
    }


def main():
    now = datetime.now(VN)
    jobs = {
        "sp500": lambda: yahoo("^GSPC"), "nasdaq": lambda: yahoo("^IXIC"), "dow": lambda: yahoo("^DJI"),
        "vix": lambda: yahoo("^VIX"), "dxy": lambda: yahoo("DX-Y.NYB"), "us10y": lambda: yahoo("^TNX", True),
        "vang": lambda: yahoo("GC=F"), "dau": lambda: yahoo("BZ=F"), "dong": lambda: yahoo("HG=F"), "thep": lambda: yahoo("HRC=F"),
        "usdvnd": lambda: yahoo("VND=X"),
        "btc": lambda: crypto("bitcoin", "BTC-USD"), "eth": lambda: crypto("ethereum", "ETH-USD"), "tongCrypto": crypto_total,
        "fed": fed_rate, "cpiMy": us_cpi, "gdpMy": us_gdp,
        "vnindex": vnindex, "khoiNgoai": vn_foreign, "nganh": vn_sectors, "vn30": vn30, "hangseng": lambda: yahoo("^HSI"), "shanghai": lambda: yahoo("000001.SS"), "kospi": lambda: yahoo("^KS11"),
        "maCoPhieu": per_stock, "quy": funds, "usdVCB": usd_vcb,
        "tin": lambda: news(now),
    }
    out_file = OUT
    old = {}
    if out_file.exists():
        old = json.loads(out_file.read_text(encoding="utf-8").split("=", 1)[1].rstrip().rstrip(";")).get("so", {})

    def run(item):
        key, job = item
        try:
            r = job()
            print(f"OK   {key}: {r.get('gia', '')} {r.get('ngay', '')}")
            return key, r
        except Exception as e:
            print(f"LOI  {key}: {type(e).__name__}: {e}")
            prev = old.get(key) or {}
            return key, {"loi": True, "ngayCuoi": prev.get("ngay") or prev.get("ngayCuoi")}

    with ThreadPoolExecutor(5) as ex:
        data = dict(ex.map(run, jobs.items()))
    ok = sum(not v.get("loi") for v in data.values())
    print(f"KET QUA: {ok}/{len(jobs)} nguồn chạy được")
    if ok < len(jobs) / 2:
        sys.exit("Quá nhiều nguồn lỗi, giữ nguyên data.js cũ.")

    manual = json.loads((HERE / "nhap-tay.json").read_text(encoding="utf-8"))
    good = {k: v for k, v in data.items() if not v.get("loi")}
    result = {"capNhat": now.isoformat(timespec="minutes"), "so": data, "tay": manual["so"], "lich": manual["lich"],
              "den": lights(good, manual["so"])}
    out_file.write_text("window.DATA=" + json.dumps(result, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")


if __name__ == "__main__":
    main()
