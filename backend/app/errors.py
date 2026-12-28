"""Errors the services raise. app/main.py turns them into responses."""


class NotFound(Exception):
    """The record doesn't exist."""


class Refused(Exception):
    """The request breaks a rule. The message is shown to the user."""
