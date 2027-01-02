import base64

import cv2

GREEN, RED, BLUE = (108, 123, 15), (72, 58, 178), (200, 90, 20)  # BGR


def find_fvg(candles, margin):
    """FVG : écart entre les mèches de la 1re et de la 3e bougie, pas encore entièrement comblé."""
    zones = []
    for i in range(len(candles) - 2):
        first, third, later = candles[i], candles[i + 2], candles[i + 3 :]
        if third["low"] - first["high"] > 2 * margin:
            low, high = first["high"], min([third["low"]] + [c["low"] for c in later])
            direction = "bullish"
        elif first["low"] - third["high"] > 2 * margin:
            low, high = max([third["high"]] + [c["high"] for c in later]), first["low"]
            direction = "bearish"
        else:
            continue
        if high - low > margin:
            zones.append({"direction": direction, "low": round(low, 5), "high": round(high, 5), "index": i})
    return zones[-3:]


def draw(img, candles, structure, scale):
    out = img.copy()
    y = lambda price: int(round((price - scale["b"]) / scale["a"]))
    x = lambda index: int(candles[index]["x"])
    end = x(len(candles) - 1)

    placed = []  # rectangles déjà occupés par une étiquette

    def text(value, px, py, color):
        (w, h), _ = cv2.getTextSize(value, cv2.FONT_HERSHEY_SIMPLEX, 0.4, 1)
        # décale l'étiquette vers le haut ou le bas jusqu'à trouver une place libre
        for shift in (0, -12, 12, -24, 24, -36, 36, -48, 48):
            box = (px, py + shift - h, px + w, py + shift + 2)
            if not any(box[0] < b[2] and b[0] < box[2] and box[1] < b[3] and b[1] < box[3] for b in placed):
                py += shift
                break
        placed.append((px, py - h, px + w, py + 2))
        cv2.putText(out, value, (px, py), cv2.FONT_HERSHEY_SIMPLEX, 0.4, (255, 255, 255), 3, cv2.LINE_AA)  # halo
        cv2.putText(out, value, (px, py), cv2.FONT_HERSHEY_SIMPLEX, 0.4, color, 1, cv2.LINE_AA)

    layer = out.copy()
    for zone in structure["fvg"]:
        color = GREEN if zone["direction"] == "bullish" else RED
        cv2.rectangle(layer, (x(zone["index"]), y(zone["high"])), (end, y(zone["low"])), color, -1)
    out = cv2.addWeighted(layer, 0.22, out, 0.78, 0)
    for zone in structure["fvg"]:
        text("FVG", end + 6, y(zone["high"]) + 10, GREEN if zone["direction"] == "bullish" else RED)

    for block in structure["order_blocks"]:
        color = GREEN if block["direction"] == "bullish" else RED
        cv2.rectangle(out, (x(block["index"]), y(block["high"])), (end, y(block["low"])), color, 1)
        text("OB", x(block["index"]) + 3, y(block["low"]) - 3, color)

    for level in structure["levels"]:
        py = y(level["price"])
        for px in range(int(candles[0]["x"]), end, 10):  # ligne pointillée
            cv2.line(out, (px, py), (px + 5, py), BLUE, 1)
        text("S" if level["kind"] == "support" else "R", end + 6, py + 4, BLUE)

    setup = structure["decision"]["setup"]
    if setup:
        lines = [("Entry", setup["entry"], BLUE), ("SL", setup["stop_loss"], RED)]
        lines += [(f"TP{n}", p, GREEN) for n, p in enumerate(setup["targets"], 1)]
        for name, price, color in lines:
            cv2.line(out, (end - 60, y(price)), (end, y(price)), color, 2)
            text(name, end + 24, y(price) + 4, color)

    for retest in structure["retests"]:
        px = x(len(candles) - retest["candles_ago"])
        color = RED if retest["failed"] else GREEN
        cv2.circle(out, (px, y(retest["level"])), 6, color, 1, cv2.LINE_AA)
        text("RT x" if retest["failed"] else "RT", px - 6, y(retest["level"]) + 18, color)

    for engulfing in structure["engulfings"]:
        index = len(candles) - engulfing["candles_ago"]
        bullish = engulfing["direction"] == "bullish"
        py = y(candles[index]["low"]) + 22 if bullish else y(candles[index]["high"]) - 14
        text("ENG", x(index) - 10, py, GREEN if bullish else RED)

    for rejection in structure.get("rejections", []):
        index = len(candles) - rejection["candles_ago"]
        bullish = rejection["direction"] == "bullish"
        py = y(candles[index]["low"]) + 34 if bullish else y(candles[index]["high"]) - 26
        text("REJ", x(index) - 10, py, GREEN if bullish else RED)

    for pool in structure.get("liquidity", []):
        py = y(pool["price"])
        for px in range(x(pool["from"]), end, 6):  # pointillés fins
            cv2.line(out, (px, py), (px + 2, py), (0, 140, 230), 1)
        text(pool["type"], x(pool["from"]), py - 4 if pool["type"] == "EQH" else py + 13, (0, 110, 200))

    fib = structure.get("fibonacci")
    if fib:
        for level in fib["levels"]:
            py = y(level["price"])
            cv2.line(out, (x(fib["from"]), py), (end, py), (150, 60, 150), 1, cv2.LINE_AA)
            text(f"Fib {level['ratio']}", x(fib["from"]), py - 3, (150, 60, 150))

    for swing in structure["swings"]:
        offset = -7 if swing["kind"] == "high" else 7
        cv2.circle(out, (x(swing["index"]), y(swing["price"]) + offset), 2, BLUE, -1, cv2.LINE_AA)

    for event in structure["events"]:
        color = GREEN if event["direction"] == "bullish" else RED
        py = y(event["level"])
        cv2.line(out, (x(event["from"]), py), (x(event["at"]), py), color, 1, cv2.LINE_AA)
        text(event["type"], (x(event["from"]) + x(event["at"])) // 2 - 16, py - 4, color)

    return base64.b64encode(cv2.imencode(".png", out)[1].tobytes()).decode()