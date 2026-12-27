"""
File Path: /backend/run.py
Description: Local and Docker development entrypoint for the FastAPI application.
Main Features:
    - Reads backend host and port from the active .env file
    - Starts Uvicorn with source reload enabled
    - Uses a readable development console for the reloader and server
    - Keeps development-only behavior out of production and packaged execution
"""
from __future__ import annotations

import os
from pathlib import Path
import sys

import uvicorn

from settings import settings


def local_mysql():
    return (not getattr(sys, "frozen", False) and Path(__file__).resolve().parent != Path("/app")
            and settings.BACKEND_HOST in ("127.0.0.1", "::1", "localhost")
            and not settings.TESTING and settings.primary_database == "mysql" and settings.MYSQL_ENABLED)


def development_app():
    from main import app

    if not local_mysql():
        return app

    # Keep the shared main:app strict, including when imported in this process.
    async def local_app(scope, receive, send):
        if scope["type"] == "http":
            scope.setdefault("state", {})["local_mysql_schema"] = settings.MYSQL_DATABASE
        await app(scope, receive, send)

    return local_app


def main() -> None:
    local = local_mysql()
    uvicorn.run(
        "run:development_app" if local else "main:app",
        factory=local,
        host=settings.BACKEND_HOST,
        port=settings.BACKEND_PORT,
        workers=1,
        reload=True,
        reload_excludes=[".venv/*", "logs/*", "data/*"],
    )


if __name__ == "__main__":
    # The reload supervisor passes this mode to each new server process.
    os.environ["_AIIS_BACKEND_DEV_LOGGING"] = "1"
    main()
