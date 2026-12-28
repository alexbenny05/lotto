from flask import Blueprint, jsonify, request
from db import get_db
from services.collector import discover_official_pdfs, fetch_and_import_pdf_url
from services.importer import (
    commit_records,
    parse_csv_bytes,
    parse_excel_bytes,
    parse_json_bytes,
    parse_kerala_lottery_pdf_bytes,
    preview_records,
)

imports_bp = Blueprint("imports", __name__)


@imports_bp.route("/imports/logs", methods=["GET"])
def get_import_logs():
    db = get_db()
    logs = list(db.import_logs.find({}, {"_id": 0}).sort([("created_at", -1)]).limit(50))
    return jsonify({"logs": logs})


@imports_bp.route("/imports/manual", methods=["POST"])
def manual_import():
    payload = request.get_json(silent=True) or {}
    records = payload.get("records")
    if records is None:
        # Single record form submission
        records = [payload]
    mode = request.args.get("mode", payload.get("mode", "commit"))

    if mode == "preview":
        return jsonify(preview_records(records))
    return jsonify(commit_records(records, source_type="manual_entry"))


@imports_bp.route("/imports/file", methods=["POST"])
def file_import():
    if "file" not in request.files:
        return jsonify({"error": "No file uploaded"}), 400
    f = request.files["file"]
    filename = f.filename or "upload"
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    content = f.read()
    mode = request.form.get("mode", "preview")
    default_scheme = request.form.get("lottery_name", "")

    try:
        if ext == "csv":
            records = parse_csv_bytes(content)
            source_type = "csv_upload"
        elif ext in ("xlsx", "xls"):
            records = parse_excel_bytes(content)
            source_type = "excel_upload"
        elif ext == "json":
            records = parse_json_bytes(content)
            source_type = "json_upload"
        elif ext == "pdf":
            records = parse_kerala_lottery_pdf_bytes(content, default_scheme=default_scheme)
            source_type = "pdf_upload"
        else:
            return jsonify({"error": f"Unsupported file extension '.{ext}'. Use CSV, XLSX, JSON, or PDF."}), 400
    except Exception as exc:
        return jsonify({"error": f"Failed to parse {filename}: {exc}"}), 400

    if mode == "commit":
        return jsonify(commit_records(records, source_type=source_type, filename=filename))
    return jsonify({"filename": filename, "source_type": source_type, **preview_records(records)})


@imports_bp.route("/imports/official/discover", methods=["POST"])
def official_discover():
    payload = request.get_json(silent=True) or {}
    base_url = payload.get("base_url")
    return jsonify(discover_official_pdfs(base_url=base_url))


@imports_bp.route("/imports/official/fetch", methods=["POST"])
def official_fetch_pdf():
    payload = request.get_json(silent=True) or {}
    pdf_url = payload.get("pdf_url", "").strip()
    commit = bool(payload.get("commit", False))
    if not pdf_url:
        return jsonify({"ok": False, "error": "pdf_url is required"}), 400
    return jsonify(fetch_and_import_pdf_url(pdf_url, commit=commit))
