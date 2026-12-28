from datetime import datetime, timezone
from flask import Blueprint, jsonify, request
from config import LOTTERY_SCHEMES, PRIZE_CATEGORIES
from db import get_db

settings_bp = Blueprint("settings", __name__)


@settings_bp.route("/settings", methods=["GET"])
def get_settings():
    db = get_db()
    cfg = db.model_configurations.find_one({"config_name": "default"}, {"_id": 0})
    return jsonify({
        "configuration": cfg,
        "schemes": LOTTERY_SCHEMES,
        "prize_categories": PRIZE_CATEGORIES,
    })


@settings_bp.route("/settings", methods=["PUT"])
def update_settings():
    db = get_db()
    data = request.get_json(silent=True) or {}
    updates = {"updated_at": datetime.now(timezone.utc).isoformat()}
    if "weights" in data and isinstance(data["weights"], dict):
        updates["weights"] = {
            "digit_frequency": float(data["weights"].get("digit_frequency", 0.25)),
            "positional_frequency": float(data["weights"].get("positional_frequency", 0.30)),
            "ending_frequency": float(data["weights"].get("ending_frequency", 0.25)),
            "digit_sum_fit": float(data["weights"].get("digit_sum_fit", 0.20)),
        }
    if "generator_defaults" in data and isinstance(data["generator_defaults"], dict):
        updates["generator_defaults"] = data["generator_defaults"]

    db.model_configurations.update_one(
        {"config_name": "default"},
        {"$set": updates},
        upsert=True,
    )
    cfg = db.model_configurations.find_one({"config_name": "default"}, {"_id": 0})
    return jsonify({"ok": True, "configuration": cfg})
