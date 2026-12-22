"""End-to-end REST API, WebSocket, database persistence, analytics, and demo scenario tests."""
from app import database as db_module
from app.models import Task


def test_health_and_seed_counts(api_client):
    res = api_client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["robots_seeded"] == 120
    assert body["pickers_seeded"] == 200

    active = api_client.get("/api/robots?active_only=true")
    assert active.status_code == 200
    assert len(active.json()) == 3


def test_analytics_integrity_never_fakes_900_picks_per_hour(api_client):
    ov = api_client.get("/api/dashboard/overview").json()
    assert ov["throughput"]["target_picks_per_hour"] == 900.0
    assert ov["throughput"]["actual_picks_per_hour"] is None
    assert ov["throughput"]["status"] == "not_yet_measured"

    # Step simulation to advance active time and verify measured throughput
    step = api_client.post("/api/simulation/step", json={"steps": 15})
    assert step.status_code == 200

    ov2 = api_client.get("/api/dashboard/overview").json()
    assert ov2["throughput"]["status"] == "measured"
    assert ov2["throughput"]["measured_sim_time_seconds"] == 15.0
    assert ov2["throughput"]["actual_picks_per_hour"] is not None
    assert ov2["throughput"]["actual_picks_per_hour"] != 900.0


def test_all_five_demo_scenarios_via_api(api_client):
    for sid in [1, 2, 3, 4, 5]:
        res = api_client.post(f"/api/simulation/scenario/{sid}")
        assert res.status_code == 200
        data = res.json()
        assert data["scenario_id"] == sid
        assert data["summary"]


def test_websocket_fleet_receives_initial_snapshot(api_client):
    with api_client.websocket_connect("/ws/fleet") as ws:
        msg = ws.receive_json()
        assert msg["type"] == "initial_snapshot"
        assert len(msg["payload"]["active_robots"]) == 3
        ws.send_text("ping")
        pong = ws.receive_json()
        assert pong["type"] == "pong"


def test_database_persistence_across_engine_reconnection(test_db_url, api_client):
    create_res = api_client.post(
        "/api/tasks",
        json={"pickup_location": "P-02", "delivery_location": "D-04", "priority": 1, "picker_id": "HP-010"},
    )
    assert create_res.status_code == 201
    created_id = create_res.json()["id"]

    # Simulate backend restart by disposing and reconfiguring SQLAlchemy engine on the same SQLite file
    db_module.configure_database(test_db_url)
    with db_module.SessionLocal() as sess:
        persisted = sess.query(Task).filter(Task.id == created_id).first()
        assert persisted is not None
        assert persisted.pickup_location == "P-02"
        assert persisted.delivery_location == "D-04"
