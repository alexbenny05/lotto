from datetime import datetime, timezone
from flask import Blueprint, jsonify, request
from db import get_db
from services.statistics_engine import (
    compute_dashboard_summary,
    compute_full_statistics,
    compute_prize_wise_analysis,
)

analytics_bp = Blueprint("analytics", __name__)


@analytics_bp.route("/analytics/dashboard", methods=["GET"])
def dashboard_summary():
    db = get_db()
    cached = db.analysis_cache.find_one({"cache_key": "dashboard_summary"}, {"_id": 0})
    if cached and "payload" in cached:
        return jsonify(cached["payload"])

    payload = compute_dashboard_summary()
    db.analysis_cache.update_one(
        {"cache_key": "dashboard_summary"},
        {"$set": {"cache_key": "dashboard_summary", "payload": payload, "computed_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True,
    )
    return jsonify(payload)


@analytics_bp.route("/analytics/statistics", methods=["GET"])
def full_statistics():
    lottery = request.args.get("lottery_name")
    prize = request.args.get("prize_category")
    start_date = request.args.get("start_date")
    end_date = request.args.get("end_date")
    return jsonify(compute_full_statistics(lottery, prize, start_date, end_date))


@analytics_bp.route("/analytics/prize-wise", methods=["GET"])
def prize_wise():
    lottery = request.args.get("lottery_name")
    start_date = request.args.get("start_date")
    end_date = request.args.get("end_date")
    return jsonify(compute_prize_wise_analysis(lottery, start_date, end_date))
