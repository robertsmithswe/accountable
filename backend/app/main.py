"""Creates the app: the database, the routes and plain error messages."""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.db import Database, database_path
from app.errors import NotFound, Refused
from app.routes import activities, contacts, dashboard, deals, organizations
from app.seed import fill_if_new


def create_app(path: Path | None = None) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app: FastAPI):
        app.state.db = Database(path or database_path())
        fill_if_new(app.state.db)
        yield
        app.state.db.close()

    app = FastAPI(title="Accountable", lifespan=lifespan)
    for module in (organizations, contacts, deals, activities, dashboard):
        app.include_router(module.router, prefix="/api")

    @app.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    @app.exception_handler(NotFound)
    def not_found(_request: Request, _error: NotFound) -> JSONResponse:
        return _message(404, "This record doesn't exist. It may have been deleted.")

    @app.exception_handler(Refused)
    def refused(_request: Request, error: Refused) -> JSONResponse:
        return _message(422, str(error))

    @app.exception_handler(RequestValidationError)
    def invalid(_request: Request, error: RequestValidationError) -> JSONResponse:
        return _message(422, "; ".join(_describe(e) for e in error.errors()))

    return app


def _message(status: int, text: str) -> JSONResponse:
    return JSONResponse({"detail": text}, status_code=status)


def _describe(error: dict) -> str:
    field = " ".join(str(part) for part in error["loc"][1:]).replace("_", " ")
    message = error["msg"].removeprefix("Value error, ")
    return f"{field}: {message}" if field else message
