"""Lecture d'un export MetaTrader 5 et dessin d'un graphique à partir des prix exacts."""
import csv
import io
from datetime import datetime

import cv2
import numpy as np

SHOWN = 150
TIMEFRAMES = {5: "M5", 15: "M15", 60: "H1", 240: "H4"}


def parse(raw: bytes):
    text = raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig")
    candles = []
    for row in csv.DictReader(io.StringIO(text), delimiter="\t"):
        c = {k: float(row[f"<{k.upper()}>"]) for k in ("open", "high", "low", "close")}
        if not c["low"] <= min(c["open"], c["close"]) <= max(c["open"], c["close"]) <= c["high"]:
            raise ValueError("Bougie incohérente")
        c["time"] = datetime.strptime(f"{row['<DATE>']} {row['<TIME>']}", "%Y.%m.%d %H:%M:%S")
        c["color"] = "bull" if c["close"] >= c["open"] else "bear"
        candles.append(c)
    candles.sort(key=lambda c: c["time"])
    return candles[-SHOWN:]


def timeframe(candles):
    steps = sorted((b["time"] - a["time"]).total_seconds() / 60 for a, b in zip(candles, candles[1:]))
    return TIMEFRAMES.get(int(steps[len(steps) // 2]))


def render(candles):
    """Retourne l'image et l'échelle (prix = a * y + b), comme pour une capture."""
    img = np.full((720, 1280, 3), 255, np.uint8)
    top, bottom = max(c["high"] for c in candles), min(c["low"] for c in candles)
    a = -((top - bottom) or 1) / 640
    b = top - a * 40
    y = lambda price: int(round((price - b) / a))
    decimals = 5 if top < 20 else 2

    for i in range(6):
        value = bottom + (top - bottom) * i / 5
        cv2.line(img, (20, y(value)), (1180, y(value)), (235, 235, 235), 1)
        cv2.putText(img, f"{value:.{decimals}f}", (1190, y(value) + 4), cv2.FONT_HERSHEY_SIMPLEX, 0.4, (60, 60, 60), 1)

    for i, c in enumerate(candles):
        c["x"] = x = 24 + i * 7.4
        color = (108, 123, 15) if c["color"] == "bull" else (72, 58, 178)
        cv2.line(img, (int(x), y(c["high"])), (int(x), y(c["low"])), color, 1)
        upper, lower = sorted((y(c["open"]), y(c["close"])))
        cv2.rectangle(img, (int(x) - 2, upper), (int(x) + 2, lower), color, -1)

    return img, {"a": a, "b": b}