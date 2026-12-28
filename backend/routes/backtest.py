from flask import Blueprint, jsonify, request
from services.backtester import run_chronological_backtest

backtest_bp = Blueprint("backtest", __name__)


@backtest_bp.route("/backtest/run", methods=["POST"])
def run_backtest():
    data = request.get_json(silent=True) or {}
    result = run_chronological_backtest(
        method=data.get("method", "combined"),
        k=int(data.get("k", 10)),
        lottery_name=data.get("lottery_name"),
        prize_category=data.get("prize_category"),
        min_history_draws=int(data.get("min_history_draws", 3)),
    )
    return jsonify(result)
