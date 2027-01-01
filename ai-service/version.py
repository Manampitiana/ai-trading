from decision import MAX_AGE, MIN_RR
from structure import SWING

# À augmenter à chaque changement d'une règle ou de la lecture des images
ENGINE_VERSION = "1.1.0"


def engine_info():
    return {"version": ENGINE_VERSION, "swing": SWING, "min_rr": MIN_RR, "max_break_age": MAX_AGE}