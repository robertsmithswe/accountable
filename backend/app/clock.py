"""The one place that knows what time it is, so tests can replace it."""

from datetime import date, datetime


def now() -> datetime:
    """The computer's local time, to the second and with no time zone."""
    return datetime.now().replace(microsecond=0)


def today() -> date:
    return now().date()
