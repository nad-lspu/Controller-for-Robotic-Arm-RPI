import os
from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker


database_path = os.getenv("TRACE_DATABASE_PATH")

if database_path:
    database_file = Path(database_path)
    database_file.parent.mkdir(parents=True, exist_ok=True)
    SQLITE_DATABASE_URL = f"sqlite:///{database_file.as_posix()}"
else:
    SQLITE_DATABASE_URL = "sqlite:///database/rpi-robot-database.db"

engine = create_engine(
    SQLITE_DATABASE_URL,
    connect_args={"check_same_thread": False}
)

SessionLocal = sessionmaker(
    autoflush=False,
    autocommit=False,
    bind=engine
)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
