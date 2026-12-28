from bson import ObjectId
from flask import Blueprint, Response, jsonify, request
from db import get_db, invalidate_analysis_cache
from services.exporter import results_to_csv_bytes, results_to_excel_bytes

results_bp = Blueprint("results", __name__)


def _build_query():
    query = {}
    lottery = request.args.get("lottery_name")
    prize = request.args.get("prize_category")
    start_date = request.args.get("start_date")
    end_date = request.args.get("end_date")
    search = request.args.get("search", "").strip()

    if lottery and lottery != "all":
        query["lottery_name"] = lottery
    if prize and prize != "all":
        query["prize_category"] = prize
    if start_date or end_date:
        dq = {}
        if start_date:
            dq["$gte"] = start_date
        if end_date:
            dq["$lte"] = end_date
        query["draw_date"] = dq
    if search:
        query["$or"] = [
            {"ticket_number": {"$regex": search, "$options": "i"}},
            {"four_digit": {"$regex": search, "$options": "i"}},
            {"draw_number": {"$regex": search, "$options": "i"}},
        ]
    return query


@results_bp.route("/results", methods=["GET"])
def list_results():
    db = get_db()
    query = _build_query()
    page = max(1, int(request.args.get("page", 1)))
    limit = min(200, max(1, int(request.args.get("limit", 50))))
    skip = (page - 1) * limit

    total = db.lottery_results.count_documents(query)
    cursor = (
        db.lottery_results.find(query, {"_id": 0})
        .sort([("draw_date", -1), ("prize_category", 1)])
        .skip(skip)
        .limit(limit)
    )
    items = list(cursor)
    return jsonify({
        "total": total,
        "page": page,
        "limit": limit,
        "pages": (total + limit - 1) // limit if total else 0,
        "items": items,
    })


@results_bp.route("/draws", methods=["GET"])
def list_draws():
    db = get_db()
    query = {}
    lottery = request.args.get("lottery_name")
    if lottery and lottery != "all":
        query["lottery_name"] = lottery

    cursor = db.lottery_draws.find(query).sort([("draw_date", -1), ("created_at", -1)]).limit(200)
    draws = []
    for d in cursor:
        d["id"] = str(d.pop("_id"))
        draws.append(d)
    return jsonify({"draws": draws})


@results_bp.route("/draws/<draw_id>", methods=["GET"])
def get_draw_detail(draw_id: str):
    db = get_db()
    try:
        oid = ObjectId(draw_id)
    except Exception:
        return jsonify({"error": "Invalid draw ID"}), 400

    draw = db.lottery_draws.find_one({"_id": oid})
    if not draw:
        return jsonify({"error": "Draw not found"}), 404

    draw["id"] = str(draw.pop("_id"))
    results = list(db.lottery_results.find({"draw_id": draw_id}, {"_id": 0}))
    return jsonify({"draw": draw, "results": results})


@results_bp.route("/draws/<draw_id>", methods=["DELETE"])
def delete_draw(draw_id: str):
    db = get_db()
    try:
        oid = ObjectId(draw_id)
    except Exception:
        return jsonify({"error": "Invalid draw ID"}), 400

    res = db.lottery_draws.delete_one({"_id": oid})
    if res.deleted_count == 0:
        return jsonify({"error": "Draw not found"}), 404
    db.lottery_results.delete_many({"draw_id": draw_id})
    invalidate_analysis_cache(db)
    return jsonify({"deleted": True, "draw_id": draw_id})


@results_bp.route("/export/csv", methods=["GET"])
def export_csv():
    db = get_db()
    query = _build_query()
    rows = list(db.lottery_results.find(query, {"_id": 0}).sort([("draw_date", -1)]))
    data = results_to_csv_bytes(rows)
    return Response(
        data,
        mimetype="text/csv",
        headers={"Content-Disposition": "attachment; filename=kerala_lottery_results.csv"},
    )


@results_bp.route("/export/excel", methods=["GET"])
def export_excel():
    db = get_db()
    query = _build_query()
    rows = list(db.lottery_results.find(query, {"_id": 0}).sort([("draw_date", -1)]))
    data = results_to_excel_bytes(rows)
    return Response(
        data,
        mimetype="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=kerala_lottery_results.xlsx"},
    )
