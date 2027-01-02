"""Cassure, retest, confirmation, TP 2R. Règles fixées avant le test.
Usage : python strategy_retest.py fichier.csv [fichier2.csv ...]"""
import sys

from backtest import load, report
from strategy_smc import BUFFER, mirror, simulate
from structure import find_swings

WAIT = 12  # bougies après la cassure pour le retest et la confirmation


def buys(candles):
    known = {s["index"] + 3: s for s in find_swings(candles) if s["kind"] == "high"}
    levels, setups, active = [], [], None
    for i in range(1, len(candles) - 1):
        c = candles[i]
        if i in known:
            levels.append(known[i]["price"])
        recent = candles[max(0, i - 119) : i + 1]
        tol = sum(x["high"] - x["low"] for x in recent) / len(recent) * 0.5

        broken = [p for p in levels if c["close"] > p]
        if broken:
            levels = [p for p in levels if p not in broken]
            active = {"level": max(broken), "index": i, "low": None}
            continue
        if not active:
            continue
        level = active["level"]
        if i - active["index"] > WAIT or c["close"] < level - tol:
            active = None
            continue
        if c["low"] <= level or active["low"] is not None:
            active["low"] = c["low"] if active["low"] is None else min(active["low"], c["low"])
        if (active["low"] is not None and c["close"] > c["open"]
                and c["close"] > level and c["close"] > candles[i - 1]["high"]):
            setups.append((i + 1, active["low"] - BUFFER))
            active = None
    return setups


def run(candles):
    found = []
    for side, data in (("BUY", candles), ("SELL", [mirror(c) for c in candles])):
        found += [(index, side, data, stop) for index, stop in buys(data)]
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