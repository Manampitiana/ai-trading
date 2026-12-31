import os
import secrets

import cv2
import numpy as np
from fastapi import FastAPI, File, Form, Header, HTTPException, UploadFile

from annotate import draw, find_fvg
from candles import read_candles
from decision import decide, scenarios
from ocr import read_chart
from structure import analyse
from zones import engulfings, fibonacci, order_blocks, retests, support_resistance

API_KEY = os.environ.get("AI_SERVICE_KEY", "")
app = FastAPI(title="AI Trading Analyzer - service IA")


def count_candle_shapes(img) -> int:
    """Compte les formes verticales colorées (heuristique, pas une détection certaine)."""
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    mask = cv2.inRange(hsv, (0, 80, 60), (179, 255, 255))
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    boxes = (cv2.boundingRect(c) for c in contours)
    return sum(1 for _, _, w, h in boxes if 2 <= w <= 40 and h >= w * 1.2)


@app.post("/quality")
def quality(image: UploadFile = File(...), strategies: str = Form(""), x_api_key: str = Header("")):
    if not API_KEY or not secrets.compare_digest(x_api_key.encode(), API_KEY.encode()):
        raise HTTPException(401, "Clé invalide")

    data = np.frombuffer(image.file.read(10 * 1024 * 1024 + 1), np.uint8)
    img = cv2.imdecode(data, cv2.IMREAD_COLOR) if 0 < data.size <= 10 * 1024 * 1024 else None
    if img is None:
        raise HTTPException(422, "Image illisible")

    height, width = img.shape[:2]
    sharpness = float(cv2.Laplacian(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY), cv2.CV_64F).var())
    candles = count_candle_shapes(img)

    blocking, warnings = [], []
    if width < 800 or height < 450:
        blocking.append(f"Résolution trop faible ({width} × {height}).")
    if sharpness < 50:
        blocking.append("Image trop floue.")
    if candles < 15:
        warnings.append("Chandeliers colorés peu détectés : vérifiez la capture.")

    ocr = read_chart(img) if not blocking else None
    structure = annotated = None
    if ocr and ocr["scale"]:
        found = read_candles(img, ocr["scale"])
        if len(found) >= 30:
            # la dernière bougie est peut-être encore en formation : elle est exclue
            structure = analyse(found[:-1], margin=abs(ocr["scale"]["a"]))
            structure["last_candle"] = found[-1]
            structure["fvg"] = find_fvg(found[:-1], abs(ocr["scale"]["a"]))
            closed = found[:-1]
            structure["levels"] = support_resistance(closed, structure["swings"])
            structure["order_blocks"] = order_blocks(closed, structure["events"])
            structure["retests"] = retests(closed, structure["events"])
            structure["engulfings"] = engulfings(closed)
            structure["decision"] = decide(closed, structure)
            structure["scenarios"] = scenarios(closed, structure["swings"])
            # les stratégies choisissent ce qui est affiché ; la décision utilise toutes les règles
            chosen = lambda name: not strategies or name in strategies
            structure["fibonacci"] = fibonacci(structure["swings"]) if chosen("Fibonacci") else None
            hidden = []
            if not chosen("Structure"):
                hidden += ["events", "swings"]
            if not chosen("Smart Money"):
                hidden += ["fvg", "order_blocks"]
            if not chosen("Price Action"):
                hidden += ["levels", "retests", "engulfings"]
            annotated = draw(img, found[:-1], {**structure, **{key: [] for key in hidden}}, ocr["scale"])

    return {
        "readable": not blocking,
        "width": width,
        "height": height,
        "sharpness": round(sharpness, 1),
        "candle_shapes": candles,
        "issues": blocking + warnings,
        "ocr": ocr,
        "structure": structure,
        "annotated_png": annotated,
    }