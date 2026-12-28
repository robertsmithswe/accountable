"""The database file, and transactions on it."""

import os
import sqlite3
from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path
from threading import Lock

from sqlalchemy import URL, Connection, create_engine, event

DEFAULT_PATH = Path(__file__).resolve().parent.parent / "data" / "accountable.db"


def database_path() -> Path:
    return Path(os.environ.get("ACCOUNTABLE_DB") or DEFAULT_PATH).resolve()


class Database:
    def __init__(self, path: Path):
        path.parent.mkdir(parents=True, exist_ok=True)
        # autocommit=False makes the driver keep reads, writes and table creation
        # in real transactions, so a failed change leaves nothing behind.
        self.engine = create_engine(
            URL.create("sqlite", database=str(path)),
            connect_args={"autocommit": False, "timeout": 10},
        )
        event.listen(self.engine, "connect", _enforce_foreign_keys)
        self._writing = Lock()

    @contextmanager
    def read(self) -> Iterator[Connection]:
        with self.engine.connect() as conn:
            yield conn

    @contextmanager
    def write(self) -> Iterator[Connection]:
        """One transaction, saved at the end or undone if anything fails.

        One at a time, so two changes can't both work from the same card positions.
        """
        with self._writing, self.engine.begin() as conn:
            yield conn

    def close(self) -> None:
        self.engine.dispose()


def _enforce_foreign_keys(connection: sqlite3.Connection, _record: object) -> None:
    connection.setconfig(sqlite3.SQLITE_DBCONFIG_ENABLE_FKEY, True)
