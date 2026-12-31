import cv2
import numpy as np


def read_candles(img, scale):
    """Lit les bougies rouges/vertes et convertit les pixels en prix (valeurs estimées)."""
    height, width = img.shape[:2]
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    colors = {
        "bull": cv2.inRange(hsv, (65, 100, 60), (100, 255, 255)),
        "bear": cv2.inRange(hsv, (0, 100, 60), (8, 255, 255)) | cv2.inRange(hsv, (170, 100, 60), (179, 255, 255)),
    }

    # l'icône violette (éclair) porte une pastille rouge : on efface cette zone
    purple = cv2.inRange(hsv, (125, 60, 60), (165, 255, 255))
    count, _, stats, _ = cv2.connectedComponentsWithStats(purple)
    for x, y, w, h, _ in stats[1:count]:
        if 12 <= w <= 30 and 12 <= h <= 30:
            for mask in colors.values():
                mask[max(y - 8, 0) : y + h + 2, max(x - 2, 0) : x + w + 8] = 0

    def price(y):
        return round(scale["a"] * y + scale["b"], 5)

    found = []
    for color, mask in colors.items():
        mask[: int(height * 0.065)] = 0  # en-tête
        mask[:, int(width * 0.9) :] = 0  # axe des prix
        clean = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((4, 1), np.uint8))  # retire les pointillés
        clean = np.roll(clean, -1, axis=0)  # un noyau pair décale le masque d'un pixel
        count, _, stats, _ = cv2.connectedComponentsWithStats(clean)
        for x, y, w, h, _ in stats[1:count]:
            if not (3 <= w <= 30 and h >= 4):
                continue
            rows = np.where((mask[y : y + h, x : x + w] > 0).sum(axis=1) >= max(3, 0.6 * w))[0]
            if rows.size == 0:
                continue
            top, bottom = y + rows[0], y + rows[-1] + 1
            opening, closing = (bottom, top) if color == "bull" else (top, bottom)
            found.append((x + w / 2, {
                "x": x + w / 2,
                "color": color,
                "open": price(opening),
                "high": price(y),
                "low": price(y + h),
                "close": price(closing),
            }))

    found.sort(key=lambda item: item[0])
    if len(found) > 2:
        # les bougies sont régulièrement espacées
        pitch = float(np.median(np.diff([x for x, _ in found])))
        kept = [found[0]]
        for x, candle in found[1:]:
            gap, previous = x - kept[-1][0], kept[-1][1]
            if gap > 5 * pitch:  # grand vide : étiquettes de l'axe
                break
            if gap >= 0.75 * pitch:
                kept.append((x, candle))
            elif candle["low"] <= previous["high"] and candle["high"] >= previous["low"]:
                # deux morceaux d'une même bougie
                previous["high"] = max(previous["high"], candle["high"])
                previous["low"] = min(previous["low"], candle["low"])
            # sinon : tache isolée (icône, pastille), ignorée
        found = kept

    return [{k: v if k == "color" else float(v) for k, v in candle.items()} for _, candle in found]