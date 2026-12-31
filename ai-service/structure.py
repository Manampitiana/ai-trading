SWING = 3  # bougies requises à gauche et à droite


def find_swings(candles, n=SWING):
    swings = []
    for i in range(n, len(candles) - n):
        window = candles[i - n : i + n + 1]
        for kind, key, best in (("high", "high", max), ("low", "low", min)):
            value = candles[i][key]
            others = [c[key] for j, c in enumerate(window) if j != n]
            if best(others + [value]) == value and value not in others[:n]:
                swings.append({"kind": kind, "index": i, "price": value})
    return swings


def analyse(candles, margin=0.0, n=SWING):
    """candles : bougies clôturées uniquement. Cassure validée à la clôture."""
    swings = find_swings(candles, n)
    open_levels = {"high": [], "low": []}  # tous les swings pas encore cassés
    events, direction = [], None

    for i, candle in enumerate(candles):
        for swing in swings:
            if swing["index"] + n == i:  # connu seulement après confirmation
                open_levels[swing["kind"]].append(swing)
        for kind, new, sign in (("high", "bullish", 1), ("low", "bearish", -1)):
            broken = [s for s in open_levels[kind] if (candle["close"] - s["price"]) * sign > margin]
            if not broken:
                continue
            # un seul événement par bougie : le niveau cassé le plus éloigné
            level = max(broken, key=lambda s: s["price"] * sign)
            events.append({
                "type": "CHoCH" if direction and direction != new else "BOS",
                "direction": new,
                "level": level["price"],
                "close": candle["close"],
                "candles_ago": len(candles) - i,
                "from": level["index"],
                "at": i,
            })
            direction = new
            open_levels[kind] = [s for s in open_levels[kind] if s not in broken]

    highs = [s["price"] for s in swings if s["kind"] == "high"][-2:]
    lows = [s["price"] for s in swings if s["kind"] == "low"][-2:]
    trend = "range"
    if len(highs) == 2 and len(lows) == 2:
        if highs[1] > highs[0] and lows[1] > lows[0]:
            trend = "haussière"
        elif highs[1] < highs[0] and lows[1] < lows[0]:
            trend = "baissière"

    # les swings et la dernière cassure se contredisent : pas de tendance affirmée
    if (trend, direction) in (("baissière", "bullish"), ("haussière", "bearish")):
        trend = "en transition"

    return {
        "trend": trend,
        "events": events[-3:],
        "swings": swings,
        "candles": len(candles),
        "rule": f"Swing {n}/{n}, cassure validée à la clôture",
    }