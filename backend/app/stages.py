"""The pipeline's stages: their order, usual probabilities and which are open."""

from typing import Literal

Stage = Literal["new", "qualified", "proposal", "negotiation", "won", "lost"]

PROBABILITY: dict[str, int] = {
    "new": 5,
    "qualified": 20,
    "proposal": 40,
    "negotiation": 75,
    "won": 100,
    "lost": 0,
}
STAGES = list(PROBABILITY)
OPEN_STAGES = STAGES[:4]


def is_open(stage: str) -> bool:
    return stage in OPEN_STAGES


def label(stage: str) -> str:
    return stage.capitalize()


def furthest(stage: str, previous: str = "new") -> str:
    """The furthest open stage reached, once a deal that had reached `previous` is at `stage`.

    A won deal went all the way. A lost deal got no further than it already had.
    """
    if stage == "won":
        return "negotiation"
    if stage == "lost":
        return previous
    return max(stage, previous, key=OPEN_STAGES.index)
