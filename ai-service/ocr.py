import os
import re

import cv2
import numpy as np
import pytesseract

WINDOWS_PATH = r"C:\Program Files\Tesseract-OCR\tesseract.exe"
if os.path.exists(os.environ.get("TESSERACT_CMD", WINDOWS_PATH)):
    pytesseract.pytesseract.tesseract_cmd = os.environ.get("TESSERACT_CMD", WINDOWS_PATH)

SCALE = 3
TIMEFRAMES = {"5": "M5", "15": "M15", "60": "H1", "1h": "H1", "240": "H4", "4h": "H4"}


def prepare(img):
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    if gray.mean() < 128:  # thème sombre
        gray = 255 - gray
    return cv2.resize(gray, None, fx=SCALE, fy=SCALE, interpolation=cv2.INTER_CUBIC)


def read_timeframe(img):
    height, width = img.shape[:2]
    text = pytesseract.image_to_string(prepare(img[: int(height * 0.12), : int(width * 0.6)]))
    for line in text.splitlines():
        # ex. « Gold Spot / U.S. Dollar · 15 · ICE » (le point est parfois mal lu)
        match = re.search(r"Dollar\W+(\d{1,3}|1h|4h)\b", line) or re.search(r"[·•*»-]\s*(\d{1,3}|1h|4h)\s*[·•*«-]", line)
        if match:
            return TIMEFRAMES.get(match.group(1).lower())
    return None


def read_scale(img):
    """Ajuste prix = a * y + b sur les nombres de l'axe droit. None si non fiable."""
    width = img.shape[1]
    strip = prepare(img[:, int(width * 0.91) :])
    data = pytesseract.image_to_data(strip, config="--psm 11", output_type=pytesseract.Output.DICT)

    points = []
    for text, top, h in zip(data["text"], data["top"], data["height"]):
        if re.fullmatch(r"(\d{1,3}(,\d{3})+|\d+)\.\d+", text.strip()):
            points.append(((top + h / 2) / SCALE, float(text.strip().replace(",", ""))))

    best = []
    for i, (y1, p1) in enumerate(points):
        for y2, p2 in points[i + 1 :]:
            if abs(y2 - y1) < 20:
                continue
            a = (p2 - p1) / (y2 - y1)
            if a >= 0:  # le prix doit diminuer vers le bas
                continue
            inliers = [(y, p) for y, p in points if abs((p - p1) - a * (y - y1)) <= abs(a) * 3]
            if len(inliers) > len(best):
                best = inliers

    if len(best) < 4:
        return None
    ys, prices = map(np.array, zip(*best))
    a, b = np.polyfit(ys, prices, 1)
    error = float(np.abs(a * ys + b - prices).max() / abs(a))
    return {"a": float(a), "b": float(b), "labels": len(best), "max_error_px": round(error, 2)}


def read_chart(img):
    try:
        return {"timeframe": read_timeframe(img), "scale": read_scale(img)}
    except pytesseract.TesseractError:
        return {"timeframe": None, "scale": None}
    except pytesseract.TesseractNotFoundError:
        return {"timeframe": None, "scale": None}