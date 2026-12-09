"""Optional LawLoop recovery worker.

The API processes uploads inline, so this worker is NOT required. It recovers
documents that were left in the 'uploaded' state (for example, if the API
restarted mid-request) by claiming them atomically and running the standard
ingestion workflow.

Railway note: a Railway volume attaches to exactly one service. This worker can
only read uploaded files if it shares storage with the API, so on Railway it is
only useful when deployed with access to the same files. See docs/RAILWAY_DEPLOYMENT.md.
"""
from __future__ import annotations

import logging
import time
from datetime import datetime, timedelta, timezone

from sqlalchemy import select, update

from ai.workflows.pipelines import run_document_ingestion_workflow
from app.core.database import SessionLocal, init_db
from app.models.entities import Document

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] worker: %(message)s")
logger = logging.getLogger("lawloop.worker")

STALE_AFTER = timedelta(minutes=3)


def _claim(db, doc_id: str) -> bool:
    """Atomically move a stale 'uploaded' document to 'extracting' so only one process handles it."""
    res = db.execute(
        update(Document).where(Document.id == doc_id, Document.status == "uploaded").values(status="extracting")
    )
    db.commit()
    return res.rowcount == 1


def run_worker_loop(poll_interval_seconds: int = 15) -> None:
    init_db()
    logger.info("LawLoop recovery worker started.")
    while True:
        try:
            with SessionLocal() as db:
                cutoff = datetime.now(timezone.utc) - STALE_AFTER
                candidates = db.execute(
                    select(Document.id).where(Document.status == "uploaded", Document.updated_at < cutoff).limit(5)
                ).scalars().all()
                for doc_id in candidates:
                    if not _claim(db, doc_id):
                        continue
                    doc = db.get(Document, doc_id)
                    logger.info("Recovering stalled document %s", doc_id)
                    run_document_ingestion_workflow(db, document=doc, user_id=doc.owner_id)
        except Exception:
            logger.exception("Worker poll iteration failed")
        time.sleep(poll_interval_seconds)


if __name__ == "__main__":
    run_worker_loop()
