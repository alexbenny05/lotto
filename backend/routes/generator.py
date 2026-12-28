from flask import Blueprint, jsonify, request
from services.generator import generate_four_digit_intelligence

generator_bp = Blueprint("generator", __name__)


@generator_bp.route("/generator/candidates", methods=["POST", "GET"])
def generate_candidates():
    if request.method == "GET":
        data = request.args
    else:
        data = request.get_json(silent=True) or {}

    def _as_bool(val, default=True):
        if val is None:
            return default
        if isinstance(val, bool):
            return val
        return str(val).lower() in ("1", "true", "yes")

    result = generate_four_digit_intelligence(
        lottery_name=data.get("lottery_name"),
        prize_category=data.get("prize_category"),
        start_date=data.get("start_date"),
        end_date=data.get("end_date"),
        method=data.get("method", "combined"),
        num_candidates=int(data.get("num_candidates", 10)),
        allow_repeated_digits=_as_bool(data.get("allow_repeated_digits"), True),
        allow_consecutive_digits=_as_bool(data.get("allow_consecutive_digits"), True),
    )
    return jsonify(result)
