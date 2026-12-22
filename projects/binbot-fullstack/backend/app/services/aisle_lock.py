"""
Atomic aisle-segment reservation, occupancy tracking, deadlock prevention, and fault reconciliation.

Deadlock Prevention Strategy:
- Multi-segment reservation sets are sorted lexicographically by canonical Segment ID
  (global resource ordering), eliminating circular wait.
- All-or-nothing atomic acquisition under a synchronized critical section + transactional
  SQLite conditional update ensures no robot ever holds a partial lock set while waiting.

Production Note:
- SQLite + process-local RLock is safe for a single-process local academic deployment.
- Multi-process or distributed production deployments require PostgreSQL row-level locks
  (SELECT ... FOR UPDATE) or conditional atomic UPDATEs with unique ownership constraints.
"""
import threading
from dataclasses import dataclass

from sqlalchemy import update
from sqlalchemy.orm import Session

from app.models import (
    AisleSegment,
    ReservationAudit,
    Robot,
    SegmentStatus,
    utcnow,
)


_AISLE_LOCK = threading.RLock()


@dataclass
class ReservationResult:
    granted: bool
    segment_ids: list[str]
    denied_segments: list[str]
    reason: str


def _log_audit(
    db: Session,
    segment_id: str,
    robot_id: str | None,
    action: str,
    outcome: str,
    reason: str,
) -> None:
    db.add(
        ReservationAudit(
            segment_id=segment_id,
            robot_id=robot_id,
            action=action,
            outcome=outcome,
            reason=reason,
            timestamp=utcnow(),
        )
    )


def reserve_segments_atomic(
    db: Session,
    robot_id: str,
    segment_ids: list[str],
) -> ReservationResult:
    """
    Atomically reserve one or more aisle segments in deterministic global ID order.
    If any segment cannot be reserved, zero segments are acquired (no partial hold-and-wait).
    """
    if not segment_ids:
        return ReservationResult(True, [], [], "No segments requested.")

    ordered_ids = sorted(set(segment_ids))

    with _AISLE_LOCK:
        robot = db.query(Robot).filter(Robot.id == robot_id).first()
        if not robot:
            return ReservationResult(False, ordered_ids, ordered_ids, f"Robot {robot_id} not found.")
        if not robot.is_online:
            for sid in ordered_ids:
                _log_audit(db, sid, robot_id, "REQUEST", "DENIED", "Offline robot cannot reserve aisle segments.")
            db.flush()
            return ReservationResult(False, ordered_ids, ordered_ids, f"Robot {robot_id} is offline.")

        # Fetch all requested segments in deterministic global order
        segments = (
            db.query(AisleSegment)
            .filter(AisleSegment.id.in_(ordered_ids))
            .order_by(AisleSegment.id.asc())
            .all()
        )
        seg_map = {s.id: s for s in segments}
        missing = [sid for sid in ordered_ids if sid not in seg_map]
        if missing:
            return ReservationResult(False, ordered_ids, missing, f"Unknown segment(s): {', '.join(missing)}")

        denied: list[str] = []
        denial_reasons: list[str] = []

        for sid in ordered_ids:
            seg = seg_map[sid]
            # Duplicate request by same robot is explicitly rejected/flagged without corrupting state
            if seg.reserved_by == robot_id:
                denied.append(sid)
                denial_reasons.append(f"{sid} already reserved by {robot_id} (duplicate request)")
            elif seg.status == SegmentStatus.RECONCILIATION_REQUIRED.value:
                denied.append(sid)
                denial_reasons.append(f"{sid} requires safety reconciliation before use")
            elif seg.status == SegmentStatus.BLOCKED_BY_HUMAN.value:
                denied.append(sid)
                denial_reasons.append(f"{sid} is blocked by human crossing zone")
            elif seg.reserved_by is not None and seg.reserved_by != robot_id:
                denied.append(sid)
                denial_reasons.append(f"{sid} reserved by {seg.reserved_by}")
            elif seg.occupied_by is not None and seg.occupied_by != robot_id:
                denied.append(sid)
                denial_reasons.append(f"{sid} physically occupied by {seg.occupied_by}")
            elif seg.status != SegmentStatus.AVAILABLE.value:
                denied.append(sid)
                denial_reasons.append(f"{sid} status is {seg.status}")

        if denied:
            reason_str = "; ".join(denial_reasons)
            for sid in ordered_ids:
                _log_audit(db, sid, robot_id, "DENY", "DENIED", reason_str)
            db.flush()
            return ReservationResult(False, ordered_ids, denied, reason_str)

        # Conditional atomic updates in global order
        now = utcnow()
        acquired: list[str] = []
        for sid in ordered_ids:
            stmt = (
                update(AisleSegment)
                .where(
                    AisleSegment.id == sid,
                    AisleSegment.reserved_by.is_(None),
                    AisleSegment.occupied_by.is_(None),
                    AisleSegment.status == SegmentStatus.AVAILABLE.value,
                )
                .values(
                    reserved_by=robot_id,
                    status=SegmentStatus.RESERVED.value,
                    reserved_at=now,
                    updated_at=now,
                )
            )
            res = db.execute(stmt)
            if res.rowcount != 1:
                # Roll back any provisional acquisitions in this atomic batch
                if acquired:
                    db.execute(
                        update(AisleSegment)
                        .where(AisleSegment.id.in_(acquired), AisleSegment.reserved_by == robot_id)
                        .values(
                            reserved_by=None,
                            status=SegmentStatus.AVAILABLE.value,
                            reserved_at=None,
                            updated_at=now,
                        )
                    )
                reason_str = f"Concurrent contention detected on segment {sid}; atomic reservation aborted."
                _log_audit(db, sid, robot_id, "DENY", "DENIED", reason_str)
                db.flush()
                return ReservationResult(False, ordered_ids, [sid], reason_str)
            acquired.append(sid)

        for sid in acquired:
            _log_audit(
                db,
                sid,
                robot_id,
                "GRANT",
                "GRANTED",
                f"Atomic reservation granted in global order ({', '.join(acquired)}).",
            )
        db.flush()
        return ReservationResult(True, acquired, [], "Reservation granted.")


def reserve_segment(db: Session, robot_id: str, segment_id: str) -> ReservationResult:
    """Convenience wrapper for single-segment atomic reservation."""
    return reserve_segments_atomic(db, robot_id, [segment_id])


def enter_segment(db: Session, robot_id: str, segment_id: str) -> tuple[bool, str]:
    """Mark a segment as physically occupied by robot_id only if robot_id owns its reservation."""
    with _AISLE_LOCK:
        seg = db.query(AisleSegment).filter(AisleSegment.id == segment_id).first()
        robot = db.query(Robot).filter(Robot.id == robot_id).first()
        if not seg or not robot:
            return False, "Segment or robot not found."
        if seg.reserved_by != robot_id:
            _log_audit(db, segment_id, robot_id, "ENTER", "DENIED", f"Robot {robot_id} does not own reservation.")
            db.flush()
            return False, f"Robot {robot_id} cannot enter {segment_id} without owning its reservation."
        if seg.occupied_by is not None and seg.occupied_by != robot_id:
            _log_audit(db, segment_id, robot_id, "ENTER", "DENIED", f"Segment occupied by {seg.occupied_by}.")
            db.flush()
            return False, f"Segment {segment_id} is physically occupied by {seg.occupied_by}."

        now = utcnow()
        seg.occupied_by = robot_id
        seg.status = SegmentStatus.OCCUPIED.value
        seg.updated_at = now
        robot.current_segment_id = segment_id
        db.flush()
        return True, f"Robot {robot_id} entered {segment_id}."


def release_segment(
    db: Session,
    robot_id: str,
    segment_id: str,
    verified_exit: bool = True,
) -> tuple[bool, str]:
    """
    Release a robot's reservation on segment_id only after verifying physical exit.
    Prevents blind release while a robot may still occupy the segment.
    """
    with _AISLE_LOCK:
        seg = db.query(AisleSegment).filter(AisleSegment.id == segment_id).first()
        robot = db.query(Robot).filter(Robot.id == robot_id).first()
        if not seg:
            return False, f"Segment {segment_id} not found."
        if seg.reserved_by != robot_id and seg.occupied_by != robot_id:
            _log_audit(
                db,
                segment_id,
                robot_id,
                "RELEASE",
                "DENIED",
                f"Robot {robot_id} does not hold reservation or occupancy on {segment_id}.",
            )
            db.flush()
            return False, f"Robot {robot_id} does not hold {segment_id}."

        if not verified_exit:
            seg.status = SegmentStatus.RECONCILIATION_REQUIRED.value
            seg.updated_at = utcnow()
            _log_audit(
                db,
                segment_id,
                robot_id,
                "MARK_UNAVAILABLE",
                "PENDING_RECONCILIATION",
                "Exit not verified; segment marked RECONCILIATION_REQUIRED instead of blindly releasing.",
            )
            db.flush()
            return False, f"Exit from {segment_id} not verified; marked RECONCILIATION_REQUIRED."

        now = utcnow()
        if robot and robot.current_segment_id == segment_id:
            robot.current_segment_id = None
        seg.occupied_by = None
        seg.reserved_by = None
        seg.reserved_at = None
        if seg.status != SegmentStatus.BLOCKED_BY_HUMAN.value:
            seg.status = SegmentStatus.AVAILABLE.value
        seg.updated_at = now
        _log_audit(db, segment_id, robot_id, "RELEASE", "RELEASED", "Verified safe exit; segment released.")
        db.flush()
        return True, f"Segment {segment_id} released by {robot_id}."


def reconcile_robot_reservations(
    db: Session,
    robot_id: str,
    occupancy_verified: bool,
    verified_occupied_segment_id: str | None = None,
    reason: str = "Fault reservation reconciliation",
) -> dict:
    """
    Reconcile all reservations/occupancies held by robot_id upon fault, offline status, or timeout.
    - If occupancy is NOT verified (uncertain position / comm loss), affected segments are marked
      RECONCILIATION_REQUIRED and are NOT released to other robots.
    - If occupancy IS verified, unoccupied reservations are safely released while any physically
      occupied segment remains protected until cleared.
    """
    with _AISLE_LOCK:
        affected = (
            db.query(AisleSegment)
            .filter((AisleSegment.reserved_by == robot_id) | (AisleSegment.occupied_by == robot_id))
            .order_by(AisleSegment.id.asc())
            .all()
        )
        released: list[str] = []
        marked_unavailable: list[str] = []
        now = utcnow()

        for seg in affected:
            if not occupancy_verified:
                seg.status = SegmentStatus.RECONCILIATION_REQUIRED.value
                seg.updated_at = now
                marked_unavailable.append(seg.id)
                _log_audit(
                    db,
                    seg.id,
                    robot_id,
                    "MARK_UNAVAILABLE",
                    "RECONCILIATION_REQUIRED",
                    f"{reason}: position/occupancy uncertain; segment held unavailable.",
                )
            else:
                if verified_occupied_segment_id and seg.id == verified_occupied_segment_id:
                    seg.occupied_by = robot_id
                    seg.reserved_by = robot_id
                    seg.status = SegmentStatus.RECONCILIATION_REQUIRED.value
                    seg.updated_at = now
                    marked_unavailable.append(seg.id)
                    _log_audit(
                        db,
                        seg.id,
                        robot_id,
                        "RECONCILE",
                        "OCCUPIED_PROTECTED",
                        f"{reason}: robot verified physically inside {seg.id}; protected from other traffic.",
                    )
                else:
                    seg.occupied_by = None
                    seg.reserved_by = None
                    seg.reserved_at = None
                    if seg.status != SegmentStatus.BLOCKED_BY_HUMAN.value:
                        seg.status = SegmentStatus.AVAILABLE.value
                    seg.updated_at = now
                    released.append(seg.id)
                    _log_audit(
                        db,
                        seg.id,
                        robot_id,
                        "RECONCILE",
                        "RELEASED",
                        f"{reason}: verified unoccupied; safely released.",
                    )

        db.flush()
        return {
            "robot_id": robot_id,
            "occupancy_verified": occupancy_verified,
            "released_segments": released,
            "reconciliation_required_segments": marked_unavailable,
        }


def clear_reconciled_segment(db: Session, segment_id: str, note: str = "Operator verified segment clear") -> tuple[bool, str]:
    """Clear a RECONCILIATION_REQUIRED segment after physical clearance is verified."""
    with _AISLE_LOCK:
        seg = db.query(AisleSegment).filter(AisleSegment.id == segment_id).first()
        if not seg:
            return False, f"Segment {segment_id} not found."
        prev_owner = seg.occupied_by or seg.reserved_by
        if prev_owner:
            robot = db.query(Robot).filter(Robot.id == prev_owner).first()
            if robot and robot.current_segment_id == segment_id:
                robot.current_segment_id = None
        seg.occupied_by = None
        seg.reserved_by = None
        seg.reserved_at = None
        seg.status = SegmentStatus.AVAILABLE.value
        seg.updated_at = utcnow()
        _log_audit(db, segment_id, prev_owner, "RECONCILE", "CLEARED", note)
        db.flush()
        return True, f"Segment {segment_id} cleared and marked AVAILABLE."
