"""Concurrency, deadlock-prevention, and fault-reconciliation tests for aisle segment locking."""
from concurrent.futures import ThreadPoolExecutor

from app import database as db_module
from app.models import AisleSegment, FaultType, ReservationAudit, Robot, SegmentStatus
from app.services.aisle_lock import (
    clear_reconciled_segment,
    enter_segment,
    reconcile_robot_reservations,
    release_segment,
    reserve_segment,
    reserve_segments_atomic,
)
from app.services.fault_service import inject_fault


def test_concurrent_requests_for_same_segment_a01(db_session):
    """
    Two robots (RB-001 and RB-002) request segment A-01 concurrently across threads.
    Strictly at most one may acquire A-01.
    """
    def attempt(robot_id: str) -> bool:
        with db_module.SessionLocal() as sess:
            res = reserve_segment(sess, robot_id, "A-01")
            sess.commit()
            return res.granted

    with ThreadPoolExecutor(max_workers=2) as pool:
        f1 = pool.submit(attempt, "RB-001")
        f2 = pool.submit(attempt, "RB-002")
        outcomes = [f1.result(), f2.result()]

    assert outcomes.count(True) == 1
    assert outcomes.count(False) == 1

    db_session.expire_all()
    seg = db_session.query(AisleSegment).filter(AisleSegment.id == "A-01").first()
    assert seg.reserved_by in {"RB-001", "RB-002"}
    assert seg.status == SegmentStatus.RESERVED.value


def test_atomic_multi_segment_no_partial_hold_and_wait(db_session):
    """
    RB-001 reserves A-02.
    RB-002 atomically requests [A-03, A-01, A-02] (out of order).
    Because A-02 is unavailable, RB-002 must acquire ZERO segments (no partial hold-and-wait).
    """
    r1 = reserve_segment(db_session, "RB-001", "A-02")
    assert r1.granted is True

    r2 = reserve_segments_atomic(db_session, "RB-002", ["A-03", "A-01", "A-02"])
    assert r2.granted is False
    assert "A-02" in r2.denied_segments

    for sid in ["A-01", "A-03"]:
        seg = db_session.query(AisleSegment).filter(AisleSegment.id == sid).first()
        assert seg.reserved_by is None
        assert seg.status == SegmentStatus.AVAILABLE.value


def test_duplicate_reservation_request_rejected_cleanly(db_session):
    r1 = reserve_segment(db_session, "RB-001", "A-01")
    assert r1.granted is True
    r2 = reserve_segment(db_session, "RB-001", "A-01")
    assert r2.granted is False
    assert "duplicate" in r2.reason.lower()


def test_release_requires_verified_exit(db_session):
    assert reserve_segment(db_session, "RB-001", "A-01").granted is True
    ok_enter, _ = enter_segment(db_session, "RB-001", "A-01")
    assert ok_enter is True

    # Unverified exit must NOT blindly release; marks RECONCILIATION_REQUIRED
    ok_rel, _ = release_segment(db_session, "RB-001", "A-01", verified_exit=False)
    assert ok_rel is False
    seg = db_session.query(AisleSegment).filter(AisleSegment.id == "A-01").first()
    assert seg.status == SegmentStatus.RECONCILIATION_REQUIRED.value

    # Other robot cannot acquire segment pending reconciliation
    assert reserve_segment(db_session, "RB-002", "A-01").granted is False

    # After operator clearance, RB-002 can acquire A-01
    ok_clear, _ = clear_reconciled_segment(db_session, "A-01")
    assert ok_clear is True
    assert reserve_segment(db_session, "RB-002", "A-01").granted is True


def test_fault_comm_timeout_marks_segment_reconciliation_required(db_session):
    assert reserve_segment(db_session, "RB-003", "A-07").granted is True
    assert enter_segment(db_session, "RB-003", "A-07")[0] is True

    incident, rec = inject_fault(db_session, "RB-003", FaultType.COMM_TIMEOUT, "Lost heartbeat on A-07")
    assert incident.fault_type == FaultType.COMM_TIMEOUT.value
    assert "A-07" in rec["reconciliation_required_segments"]

    seg = db_session.query(AisleSegment).filter(AisleSegment.id == "A-07").first()
    assert seg.status == SegmentStatus.RECONCILIATION_REQUIRED.value
    assert reserve_segment(db_session, "RB-001", "A-07").granted is False

    audits = db_session.query(ReservationAudit).filter(ReservationAudit.segment_id == "A-07").all()
    assert len(audits) >= 3
