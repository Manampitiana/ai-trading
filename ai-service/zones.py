"""Règles : S/R = au moins 2 swings proches ; OB = dernière bougie opposée avant l'impulsion qui casse ;
retest = retour sur le niveau cassé avec clôture du bon côté ; engulfing = corps englobant le corps opposé."""


def tolerance(candles):
    return sum(c["high"] - c["low"] for c in candles) / len(candles) * 0.5


def support_resistance(candles, swings):
    tol, groups = tolerance(candles), []
    for price in sorted(s["price"] for s in swings):
        if groups and price - groups[-1][0] <= tol:
            groups[-1].append(price)
        else:
            groups.append([price])
    close = candles[-1]["close"]
    levels = [
        {"price": round(sum(g) / len(g), 5), "touches": len(g)} for g in groups if len(g) >= 2
    ]
    for level in levels:
        level["kind"] = "support" if level["price"] < close else "résistance"
    return sorted(levels, key=lambda lv: abs(lv["price"] - close))[:3]


def order_blocks(candles, events):
    blocks = {}
    for event in events:
        bullish = event["direction"] == "bullish"
        span = range(event["from"], event["at"] + 1)
        start = (min if bullish else max)(span, key=lambda i: candles[i]["low" if bullish else "high"])
        opposite = "bear" if bullish else "bull"
        index = next((i for i in range(start, max(start - 10, -1), -1) if candles[i]["color"] == opposite), None)
        if index is None:
            continue
        low, high = candles[index]["low"], candles[index]["high"]
        later = candles[event["at"] + 1 :]
        if any(c["close"] < low if bullish else c["close"] > high for c in later):
            continue  # invalidé par une clôture au-delà de la zone
        touched = any(c["low"] <= high if bullish else c["high"] >= low for c in later)
        blocks[index] = {"direction": event["direction"], "low": low, "high": high,
                         "index": index, "mitigated": touched}
    return list(blocks.values())


def retests(candles, events):
    tol, found = tolerance(candles), []
    for event in events:
        sign = 1 if event["direction"] == "bullish" else -1
        near = "low" if sign == 1 else "high"
        after = candles[event["at"] + 1 :]
        for offset, c in enumerate(after):
            if (c[near] - event["level"]) * sign <= tol:
                failed = any((k["close"] - event["level"]) * sign < 0 for k in after[offset:])
                found.append({"level": event["level"], "direction": event["direction"],
                              "candles_ago": len(after) - offset, "failed": failed})
                break
    return found


def engulfings(candles, recent=3):
    found = []
    for i in range(max(1, len(candles) - recent), len(candles)):
        prev, cur = candles[i - 1], candles[i]
        if prev["color"] == cur["color"]:
            continue
        low, high = sorted((cur["open"], cur["close"]))
        p_low, p_high = sorted((prev["open"], prev["close"]))
        slack = (high - low) * 0.05  # marge pour l'imprécision de lecture
        if high - low > p_high - p_low and low <= p_low + slack and high >= p_high - slack:
            direction = "bullish" if cur["color"] == "bull" else "bearish"
            found.append({"direction": direction, "candles_ago": len(candles) - i})
    return found


def fibonacci(swings):
    """Retracements entre le dernier swing high et le dernier swing low confirmés."""
    high = next((s for s in reversed(swings) if s["kind"] == "high"), None)
    low = next((s for s in reversed(swings) if s["kind"] == "low"), None)
    if not high or not low or high["price"] <= low["price"]:
        return None
    up = low["index"] < high["index"]
    size = high["price"] - low["price"]
    return {
        "direction": "bullish" if up else "bearish",
        "high": high["price"],
        "low": low["price"],
        "from": min(high["index"], low["index"]),
        "levels": [
            {"ratio": r, "price": round(high["price"] - r * size if up else low["price"] + r * size, 5)}
            for r in (0.382, 0.5, 0.618, 0.786)
        ],
    }


def rejections(candles, areas, recent=3):
    """Mèche d'au moins 60 % de la bougie, clôture dans le tiers opposé, et au contact d'une zone."""
    found = []
    for i in range(max(0, len(candles) - recent), len(candles)):
        c = candles[i]
        size = c["high"] - c["low"]
        if size <= 0 or not any(c["low"] <= top and c["high"] >= bottom for bottom, top in areas):
            continue
        if min(c["open"], c["close"]) - c["low"] >= 0.6 * size and c["close"] >= c["high"] - size / 3:
            found.append({"direction": "bullish", "candles_ago": len(candles) - i})
        elif c["high"] - max(c["open"], c["close"]) >= 0.6 * size and c["close"] <= c["low"] + size / 3:
            found.append({"direction": "bearish", "candles_ago": len(candles) - i})
    return found


def liquidity(candles, swings):
    """Equal highs / equal lows : deux swings presque au même prix, pas encore dépassés."""
    tol, found = tolerance(candles) * 0.3, []
    for kind, key, sign, name in (("high", "high", 1, "EQH"), ("low", "low", -1, "EQL")):
        points = [s for s in swings if s["kind"] == kind]
        for first, second in zip(points, points[1:]):
            if abs(first["price"] - second["price"]) > tol:
                continue
            level = max(first["price"] * sign, second["price"] * sign) * sign
            if any(c[key] * sign > level * sign for c in candles[second["index"] + 1 :]):
                continue  # liquidité déjà prise
            found.append({"type": name, "price": level, "from": first["index"]})
    return sorted(found, key=lambda z: z["from"])[-3:]