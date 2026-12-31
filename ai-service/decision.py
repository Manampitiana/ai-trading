from zones import tolerance

MIN_RR = 2.0
MAX_AGE = 30  # bougies depuis la dernière cassure


def result(decision, *reasons, setup=None):
    return {"decision": decision, "reasons": list(reasons), "setup": setup}


def decide(candles, s):
    if not s["events"] or s["events"][-1]["candles_ago"] > MAX_AGE:
        return result("NO TRADE", "Aucune cassure de structure récente.")
    event = s["events"][-1]
    direction = event["direction"]
    sign = 1 if direction == "bullish" else -1
    near, far = ("low", "high") if sign == 1 else ("high", "low")
    tol, entry = tolerance(candles), candles[-1]["close"]

    # zones de la dernière cassure : Order Block, puis niveau cassé encore tenu
    zones = [(b["low"], b["high"]) for b in s["order_blocks"] if b["direction"] == direction]
    if (entry - event["level"]) * sign >= 0:
        zones.append((event["level"] - tol, event["level"] + tol))
    if not zones:
        return result("NO TRADE", "Niveau cassé perdu et aucun Order Block valide.")

    recent = candles[-3:]
    zone = next((z for z in zones if any(c["low"] <= z[1] and c["high"] >= z[0] for c in recent)), None)
    if zone is None:
        return result("WAIT", "Attendre un retour du prix dans la zone (Order Block ou niveau cassé).")
    if not any(g["direction"] == direction for g in s["engulfings"]):
        return result("WAIT", f"Attendre un engulfing {'haussier' if sign == 1 else 'baissier'} dans la zone.")
    if s["engulfings"][-1]["direction"] != direction:
        return result("WAIT", "Une bougie englobante récente contredit le setup.")

    stop = (zone[0] if sign == 1 else zone[1]) - sign * tol * 0.5
    risk = (entry - stop) * sign
    if risk <= 0:
        return result("NO TRADE", "Prix déjà au-delà de l'invalidation.")
    targets = sorted(
        {w["price"] for w in s["swings"] if w["kind"] == far and (w["price"] - entry) * sign > 0},
        key=lambda p: p * sign,
    )[:3]
    if not targets:
        return result("NO TRADE", "Aucune cible structurelle visible : R:R non calculable.")
    rr = (targets[0] - entry) * sign / risk
    if rr < MIN_RR:
        return result("NO TRADE", f"R:R vers la première cible = 1:{rr:.1f}, sous le minimum 1:{MIN_RR:.0f}.")

    return result(
        "BUY" if sign == 1 else "SELL",
        "Cassure récente, prix dans la zone et engulfing concordant.",
        "Valeurs estimées depuis l'image : à vérifier sur votre plateforme (spread, news).",
        setup={"entry": entry, "stop_loss": round(stop, 5), "targets": targets, "rr": round(rr, 1)},
    )


def scenarios(candles, swings):
    """Niveaux à surveiller, à au moins une amplitude moyenne de bougie du prix (sinon c'est du bruit)."""
    close, gap = candles[-1]["close"], 2 * tolerance(candles)
    above = [s["price"] for s in swings if s["kind"] == "high" and s["price"] - close >= gap]
    below = [s["price"] for s in swings if s["kind"] == "low" and close - s["price"] >= gap]
    return {"up": min(above, default=None), "down": max(below, default=None)}