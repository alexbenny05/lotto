from flask import Blueprint, jsonify
from db import get_db, is_using_mock

health_bp = Blueprint("health", __name__)


@health_bp.route("/health", methods=["GET"])
def health_check():
    db = get_db()
    return jsonify({
        "status": "ok",
        "service": "Kerala Lotto Intelligence API",
        "database_mode": "mongomock" if is_using_mock() else "mongodb",
        "draws_count": db.lottery_draws.count_documents({}),
        "results_count": db.lottery_results.count_documents({}),
    })
