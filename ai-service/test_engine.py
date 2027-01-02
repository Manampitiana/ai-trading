"""Tests de non-régression. Lancer : python -m pytest"""
import cv2
import numpy as np

from candles import read_candles
from main import build
from ohlc import parse, render, timeframe
from decision import decide, scenarios
from structure import analyse
from zones import engulfings, fibonacci, liquidity, rejections, retests


def k(close, spread=1.0, color="bull"):
    return {"open": close, "high": close + spread, "low": close - spread, "close": close, "color": color}


def test_les_anciens_sommets_non_casses_restent_surveilles():
    path = [10, 12, 14, 20, 14, 12, 10, 6, 9, 11, 16, 11, 9, 7, 3, 6, 9, 12, 15, 18, 22, 25]
    result = analyse([k(p) for p in path])
    assert [(e["direction"], e["level"]) for e in result["events"]][-2:] == [("bullish", 17), ("bullish", 21)]
    assert result["trend"] == "en transition"


def test_retest_echoue_si_la_cloture_repasse_le_niveau():
    candles = [k(105), k(101), k(97)]
    found = retests(candles, [{"at": 0, "level": 100, "direction": "bullish"}])
    assert found[0]["failed"] is True


def test_engulfing_haussier():
    previous = {"open": 11, "close": 10, "high": 11, "low": 10, "color": "bear"}
    current = {"open": 10, "close": 12, "high": 12, "low": 10, "color": "bull"}
    assert engulfings([previous, current])[0]["direction"] == "bullish"


def test_pas_de_cassure_recente_donne_no_trade():
    assert decide([k(100)] * 5, {"events": []})["decision"] == "NO TRADE"


def test_scenarios_ignorent_les_niveaux_trop_proches():
    swings = [{"kind": "high", "price": p} for p in (100.5, 105)] + [{"kind": "low", "price": p} for p in (99.5, 95)]
    assert scenarios([k(100)] * 5, swings) == {"up": 105, "down": 95}


def test_lecture_forex_a_5_decimales_et_icone_ignoree():
    img = np.full((600, 1000, 3), 255, np.uint8)
    for i in range(40):
        x = 50 + i * 10
        cv2.rectangle(img, (x, 300), (x + 5, 330), (108, 123, 15), -1)
    cv2.circle(img, (460, 500), 9, (176, 39, 156), 2)  # icône violette
    cv2.circle(img, (467, 492), 3, (69, 54, 242), -1)  # pastille rouge

    candles = read_candles(img, {"a": -0.00001, "b": 1.06})

    assert len(candles) == 40
    assert {c["color"] for c in candles} == {"bull"}
    assert candles[0]["high"] == 1.057


def test_fibonacci_sur_un_mouvement_haussier():
    result = fibonacci([{"kind": "low", "price": 100, "index": 1}, {"kind": "high", "price": 200, "index": 9}])
    assert result["levels"][1] == {"ratio": 0.5, "price": 150}
    assert result["levels"][2]["price"] == 138.2


def test_rejection_haussiere_seulement_au_contact_d_une_zone():
    candle = {"open": 108, "high": 110, "low": 100, "close": 109, "color": "bull"}
    assert rejections([candle], [(100, 101)])[0]["direction"] == "bullish"
    assert rejections([candle], [(120, 121)]) == []


def test_un_export_mt5_produit_une_analyse_et_une_image():
    rows = ["<DATE>\t<TIME>\t<OPEN>\t<HIGH>\t<LOW>\t<CLOSE>"]
    for i in range(60):
        base = 100 + (i % 10) + i / 10
        rows.append(f"2026.01.01\t{i // 4:02d}:{i % 4 * 15:02d}:00\t{base}\t{base + 2}\t{base - 2}\t{base + 1}")
    candles = parse("\n".join(rows).encode())
    img, scale = render(candles)
    structure, png = build(candles, img, scale, "")
    assert timeframe(candles) == "M15"
    assert structure["decision"]["decision"] in ("BUY", "SELL", "WAIT", "NO TRADE")
    assert png


def test_equal_highs_tant_qu_ils_ne_sont_pas_depasses():
    swings = [{"kind": "high", "price": 110, "index": 0}, {"kind": "high", "price": 110.1, "index": 2}]
    candles = [k(100), k(100), k(100), k(100)]
    assert liquidity(candles, swings)[0]["price"] == 110.1
    assert liquidity(candles + [k(112)], swings) == []