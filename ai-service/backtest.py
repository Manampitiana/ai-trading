"""Usage : python backtest.py fichier.csv [spread]  (export MetaTrader 5, colonnes séparées par des tabulations)."""
import csv
import sys

from decision import decide
from structure import analyse
from zones import engulfings, order_blocks

WINDOW = 120  # à peu près le nombre de bougies visibles sur une capture
MARGIN = 0.16  # même ordre de grandeur que 1 pixel sur une capture


def load(path):
    candles = []
    with open(path, newline="") as f:
        for row in csv.DictReader(f, delimiter="\t"):
            c = {k: float(row[f"<{k.upper()}>"]) for k in ("open", "high", "low", "close")}
            c["color"] = "bull" if c["close"] >= c["open"] else "bear"
            c["time"] = f"{row['<DATE>']} {row['<TIME>']}"
            candles.append(c)
    return candles


def signal(window):
    s = analyse(window, margin=MARGIN)
    s["order_blocks"] = order_blocks(window, s["events"])
    s["engulfings"] = engulfings(window)
    return decide(window, s)


def h4_bucket(c):
    return c["time"][:10], int(c["time"][11:13]) // 4


def h4_directions(candles):
    """Pour chaque bougie M15 : sens de la dernière cassure H4, avec les seules bougies H4 terminées."""
    done, current, key, direction, result = [], None, None, None, []
    for c in candles:
        if h4_bucket(c) != key:
            if current:
                done = (done + [current])[-WINDOW:]
                events = analyse(done, margin=MARGIN)["events"]
                direction = events[-1]["direction"] if events else direction
            key, current = h4_bucket(c), dict(c)
        else:
            current.update(high=max(current["high"], c["high"]), low=min(current["low"], c["low"]), close=c["close"])
        result.append(direction)
    return result


def run(candles, spread, h4=None):
    trades, i = [], WINDOW
    while i < len(candles) - 1:
        d = signal(candles[i - WINDOW + 1 : i + 1])
        if d["decision"] not in ("BUY", "SELL"):
            i += 1
            continue
        sign = 1 if d["decision"] == "BUY" else -1
        if h4 and h4[i] != ("bullish" if sign == 1 else "bearish"):
            i += 1
            continue
        entry = candles[i + 1]["open"]  # entrée à l'ouverture suivante
        stop, target = d["setup"]["stop_loss"], d["setup"]["targets"][0]
        risk = (entry - stop) * sign
        if risk <= 0 or (target - entry) * sign <= 0:
            i += 1
            continue
        for j in range(i + 1, len(candles)):
            c = candles[j]
            # SL et TP dans la même bougie : on retient le SL (hypothèse prudente)
            if (c["low"] <= stop) if sign == 1 else (c["high"] >= stop):
                exit_price = min(stop, c["open"]) if sign == 1 else max(stop, c["open"])
                break
            if (c["high"] >= target) if sign == 1 else (c["low"] <= target):
                exit_price = target
                break
        else:
            break  # trade encore ouvert à la fin des données
        trades.append({"time": candles[i + 1]["time"], "side": d["decision"],
                       "r": ((exit_price - entry) * sign - spread) / risk})
        i = j + 1  # un seul trade à la fois
    return trades


def report(name, trades):
    if not trades:
        return print(f"{name:14} aucun trade")
    total = peak = drawdown = streak = worst = 0
    for t in trades:
        total += t["r"]
        peak = max(peak, total)
        drawdown = max(drawdown, peak - total)
        streak = streak + 1 if t["r"] <= 0 else 0
        worst = max(worst, streak)
    wins = sum(t["r"] > 0 for t in trades)
    print(f"{name:14} trades={len(trades):4}  réussite={100 * wins / len(trades):5.1f}%  total={total:+7.1f}R  "
          f"moyenne={total / len(trades):+.2f}R  drawdown={drawdown:.1f}R  pertes d'affilée={worst}")


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if a != "--h4"]
    spread = float(args[1]) if len(args) > 1 else 0.30
    candles = load(args[0])
    trades = run(candles, spread, h4_directions(candles) if "--h4" in sys.argv else None)
    report("Total", trades)
    report("BUY", [t for t in trades if t["side"] == "BUY"])
    report("SELL", [t for t in trades if t["side"] == "SELL"])
    for month in sorted({t["time"][:7] for t in trades}):
        report(month, [t for t in trades if t["time"].startswith(month)])