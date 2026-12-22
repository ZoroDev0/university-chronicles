"""Standalone CLI script to initialize or reset the BinBot SQLite database."""
import argparse
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"
sys.path.insert(0, str(BACKEND_DIR))

from app.database import SessionLocal, init_db  # noqa: E402
from app.seed import seed_database  # noqa: E402


def main() -> None:
    parser = argparse.ArgumentParser(description="Initialize or reset the BinBot SQLite database.")
    parser.add_argument("--reset", action="store_true", help="Drop existing data and re-seed default demo state.")
    args = parser.parse_args()

    init_db()
    with SessionLocal() as db:
        result = seed_database(db, force_reset=args.reset)
    print("BinBot database initialization complete:", result)


if __name__ == "__main__":
    main()
