"""Price Action + SMC. Règles fixées avant le test. Usage : python strategy_smc.py fichier.csv [fichier2.csv ...]"""
import sys

from backtest import h4_directions, load, report
from structure import find_swings

SPREAD, BUFFER, MIN_RR = 0.30, 0.50, 2.0
WAIT = 20  # bougies pour le CHoCH, puis pour la confirmation


def mirror(c):
    """Inverse les prix : la même logique d'achat sert pour les ventes."""
    return {"time": c["time"], "open": -c["open"], "high": -c["low"], "low": -c["high"], "close": -c["close"],
            "color": "bull" if -c["close"] >= -c["open"] else "bear"}


def confirmation(prev, c):
    size = c["high"] - c["low"]
    pin = size > 0 and min(c["open"], c["close"]) - c["low"] >= 0.6 * size and c["close"] >= c["high"] - size / 3
    engulf = (prev["close"] < prev["open"] and c["close"] > c["open"]
              and c["close"] >= prev["open"] and c["open"] <= prev["close"])
    return pin or engulf


def zones(candles, start, end):
    found = []
    for i in range(end, start - 1, -1):  # Order Block : dernière bougie baissière avant la cassure
        if candles[i]["close"] < candles[i]["open"]:
            found.append((candles[i]["low"], candles[i]["high"]))
            break
    for i in range(start, end - 1):  # FVG haussiers créés par l'impulsion
        if candles[i + 2]["low"] > candles[i]["high"]:
            found.append((candles[i]["high"], candles[i + 2]["low"]))
    return found


def buys(candles, h4, wanted):
    swings = find_swings(candles)
    highs = [s for s in swings if s["kind"] == "high"]
    lows = {s["index"] + 3: s for s in swings if s["kind"] == "low"}  # connu 3 bougies après
    pending, sweep, setups = [], None, []
    for i in range(1, len(candles) - 1):
        c = candles[i]
        if i in lows:
            pending.append(lows[i])
        taken = [s for s in pending if c["low"] < s["price"]]
        pending = [s for s in pending if s not in taken]
        if any(c["close"] > s["price"] for s in taken):  # sweep : mèche dessous, clôture au-dessus
            level = next((h["price"] for h in reversed(highs) if h["index"] + 3 <= i and h["price"] > c["close"]), None)
            if level is not None:
                sweep = {"index": i, "low": c["low"], "level": level, "choch": None}
            continue
        if not sweep:
            continue
        if c["close"] < sweep["low"]:
            sweep = None
        elif sweep["choch"] is None:
            if c["close"] > sweep["level"]:
                sweep.update(choch=i, zones=zones(candles, sweep["index"], i))
            elif i - sweep["index"] >= WAIT:
                sweep = None
        elif i - sweep["choch"] > WAIT:
            sweep = None
        elif (h4[i] == wanted and confirmation(candles[i - 1], c)
              and any(min(c["low"], candles[i - 1]["low"]) <= top and c["high"] >= bottom for bottom, top in sweep["zones"])):
            setups.append((i + 1, sweep["low"] - BUFFER))
            sweep = None
    return setups


def simulate(candles, index, stop):
    entry = candles[index]["open"]
    risk = entry - stop
    if risk <= 0:
        return None
    target = entry + MIN_RR * risk  # TP fixe à 2R
    for j in range(index, len(candles)):
        c = candles[j]
        if c["low"] <= stop:  # prudent : le SL passe avant le TP
            return j, (min(stop, c["open"]) - entry - SPREAD) / risk
        if c["high"] >= target:
            return j, (target - entry - SPREAD) / risk
    return None


def run(candles):
    h4 = h4_directions(candles)
    found = []
    for side, data, wanted in (("BUY", candles, "bullish"), ("SELL", [mirror(c) for c in candles], "bearish")):
        found += [(index, side, data, stop) for index, stop in buys(data, h4, wanted)]
    trades, busy_until = [], -1
    for index, side, data, stop in sorted(found, key=lambda s: s[0]):
        outcome = simulate(data, index, stop) if index > busy_until else None
        if outcome:
            busy_until = outcome[0]
            trades.append({"time": data[index]["time"], "side": side, "r": outcome[1]})
    return trades


if __name__ == "__main__":
    for path in sys.argv[1:]:
        trades = run(load(path))
        print(path.replace("\\", "/").split("/")[-1])
        report("Total", trades)
        report("BUY", [t for t in trades if t["side"] == "BUY"])
        report("SELL", [t for t in trades if t["side"] == "SELL"])