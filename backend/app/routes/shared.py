from typing import Annotated

from fastapi import Depends, Request

from app.db import Database


def _database(request: Request) -> Database:
    return request.app.state.db


Db = Annotated[Database, Depends(_database)]
