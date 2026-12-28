import io
import os
import sys

import pytest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

os.environ["USE_MONGOMOCK_FALLBACK"] = "true"
os.environ["MONGO_URI"] = "mongodb://nonexistent-host:27017/test_db"

from app import create_app


@pytest.fixture
def client():
    app = create_app()
    app.config["TESTING"] = True
    with app.test_client() as c:
        yield c


def test_health(client):
    resp = client.get("/api/health")
    assert resp.status_code == 200
    data = resp.get_json()
    assert data["status"] == "ok"


def test_csv_import_preserves_leading_zeros_and_analytics(client):
    csv_data = (
        "draw_date,lottery_name,draw_number,prize_category,ticket_number,prize_amount\n"
        "2026-01-01,Sthree Sakthi,SS-401,first,SA 012345,7500000\n"
        "2026-01-01,Sthree Sakthi,SS-401,fourth,0042,5000\n"
        "2026-01-08,Karunya Plus,KN-501,fourth,0891,5000\n"
        "2026-01-15,Karunya,KR-601,fifth,0042,2000\n"
        "2026-01-22,Bhagyathara,BT-101,sixth,1234,500\n"
        "2026-01-29,Samrudhi,SM-201,seventh,4321,100\n"
    ).encode("utf-8")

    # Preview first
    prev = client.post(
        "/api/imports/file",
        data={"file": (io.BytesIO(csv_data), "test.csv"), "mode": "preview"},
        content_type="multipart/form-data",
    )
    assert prev.status_code == 200
    pdata = prev.get_json()
    assert pdata["valid_new"] == 6

    # Commit
    comm = client.post(
        "/api/imports/file",
        data={"file": (io.BytesIO(csv_data), "test.csv"), "mode": "commit"},
        content_type="multipart/form-data",
    )
    assert comm.status_code == 200
    cdata = comm.get_json()
    assert cdata["inserted_records"] == 6

    # Verify leading zero preserved
    res = client.get("/api/results?search=0042")
    assert res.status_code == 200
    items = res.get_json()["items"]
    assert len(items) == 2
    assert all(it["four_digit"] == "0042" for it in items)

    # Dashboard & statistics
    dash = client.get("/api/analytics/dashboard")
    assert dash.status_code == 200
    assert dash.get_json()["total_results"] >= 6

    stats = client.get("/api/analytics/statistics")
    assert stats.status_code == 200
    assert stats.get_json()["sample_size"] >= 6

    # Candidate generation
    gen = client.post("/api/generator/candidates", json={"method": "combined", "num_candidates": 10})
    assert gen.status_code == 200
    gdata = gen.get_json()
    assert len(gdata["candidates"]) == 10
    assert all(len(c["four_digit"]) == 4 for c in gdata["candidates"])

    # Backtest
    bt = client.post("/api/backtest/run", json={"method": "combined", "k": 10, "min_history_draws": 2})
    assert bt.status_code == 200
    assert bt.get_json()["ok"] is True
