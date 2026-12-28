import io
import re
import json
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

import pandas as pd
import pdfplumber
from pypdf import PdfReader
from pymongo.errors import DuplicateKeyError

from db import get_db, invalidate_analysis_cache

SCHEME_ALIASES = {
    "sthree sakthi": "Sthree Sakthi",
    "sthreesakthi": "Sthree Sakthi",
    "ss": "Sthree Sakthi",
    "bhagyathara": "Bhagyathara",
    "bt": "Bhagyathara",
    "samrudhi": "Samrudhi",
    "samruddhi": "Samrudhi",
    "sm": "Samrudhi",
    "karunya": "Karunya",
    "kr": "Karunya",
    "suvarna keralam": "Suvarna Keralam",
    "sk": "Suvarna Keralam",
    "karunya plus": "Karunya Plus",
    "kn": "Karunya Plus",
    "dhanalekshmi": "Dhanalekshmi",
    "dl": "Dhanalekshmi",
    "special bumper": "Special Bumper",
    "bumper": "Special Bumper",
    "vishu bumper": "Special Bumper",
    "monsoon bumper": "Special Bumper",
    "thiruvonam bumper": "Special Bumper",
    "pooja bumper": "Special Bumper",
    "christmas new year bumper": "Special Bumper",
    "summer bumper": "Special Bumper",
}

PRIZE_ALIASES = {
    "1": "first",
    "1st": "first",
    "first": "first",
    "first prize": "first",
    "1st prize": "first",
    "2": "second",
    "2nd": "second",
    "second": "second",
    "second prize": "second",
    "2nd prize": "second",
    "3": "third",
    "3rd": "third",
    "third": "third",
    "third prize": "third",
    "3rd prize": "third",
    "4": "fourth",
    "4th": "fourth",
    "fourth": "fourth",
    "fourth prize": "fourth",
    "4th prize": "fourth",
    "5": "fifth",
    "5th": "fifth",
    "fifth": "fifth",
    "fifth prize": "fifth",
    "5th prize": "fifth",
    "6": "sixth",
    "6th": "sixth",
    "sixth": "sixth",
    "sixth prize": "sixth",
    "6th prize": "sixth",
    "7": "seventh",
    "7th": "seventh",
    "seventh": "seventh",
    "seventh prize": "seventh",
    "7th prize": "seventh",
    "consolation": "consolation",
    "consolation prize": "consolation",
    "cons": "consolation",
}


def normalize_scheme(name: str) -> str:
    if not name:
        return "Special Bumper"
    cleaned = re.sub(r"\s+", " ", str(name).strip())
    low = cleaned.lower()
    if low in SCHEME_ALIASES:
        return SCHEME_ALIASES[low]
    for key, val in SCHEME_ALIASES.items():
        if key in low and len(key) > 2:
            return val
    return cleaned


def normalize_prize_category(cat: str) -> str:
    if not cat:
        return "fourth"
    cleaned = re.sub(r"\s+", " ", str(cat).strip().lower())
    if cleaned in PRIZE_ALIASES:
        return PRIZE_ALIASES[cleaned]
    for key, val in PRIZE_ALIASES.items():
        if key in cleaned:
            return val
    return cleaned


def normalize_date(val: Any) -> Optional[str]:
    if val is None:
        return None
    s = str(val).strip()
    if not s or s.lower() == "nan":
        return None
    for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y", "%d.%m.%Y", "%Y/%m/%d", "%d %b %Y", "%d %B %Y"):
        try:
            return datetime.strptime(s, fmt).strftime("%Y-%m-%d")
        except ValueError:
            continue
    return None


def extract_ticket_parts(raw_ticket: Any) -> Tuple[str, str, str]:
    """
    Preserve ticket number as string with leading zeros.
    Returns (ticket_number_str, ticket_series, four_digit_str).
    """
    if raw_ticket is None:
        return "", "", ""
    s = re.sub(r"\s+", " ", str(raw_ticket).strip().upper())
    if not s or s == "NAN":
        return "", "", ""

    # Match optional 2-letter series + digits (e.g. "SA 123456" or "SA123456")
    m = re.match(r"^([A-Z]{1,3})\s*[-:]?\s*(\d+)$", s)
    if m:
        series = m.group(1)
        digits = m.group(2)
        ticket_str = f"{series} {digits}"
        four_digit = digits[-4:].zfill(4)
        return ticket_str, series, four_digit

    # Pure digits (e.g. "0412" or "412" from unformatted input)
    digits_only = re.sub(r"\D", "", s)
    if not digits_only:
        return s, "", ""

    if len(digits_only) <= 4:
        padded = digits_only.zfill(4)
        return padded, "", padded
    return digits_only, "", digits_only[-4:].zfill(4)


def validate_and_normalize_record(raw: Dict[str, Any]) -> Dict[str, Any]:
    errors = []
    draw_date = normalize_date(raw.get("draw_date") or raw.get("date"))
    if not draw_date:
        errors.append("Invalid or missing draw_date (expected YYYY-MM-DD or DD/MM/YYYY)")

    lottery_name = normalize_scheme(raw.get("lottery_name") or raw.get("lottery") or "")
    draw_number = str(raw.get("draw_number") or raw.get("draw_no") or "").strip().upper()
    if not draw_number:
        errors.append("Missing draw_number")

    prize_category = normalize_prize_category(raw.get("prize_category") or raw.get("prize") or "")
    raw_ticket = raw.get("ticket_number") or raw.get("number") or raw.get("winning_number") or ""
    ticket_number, ticket_series, four_digit = extract_ticket_parts(raw_ticket)
    if not four_digit or len(four_digit) != 4 or not four_digit.isdigit():
        errors.append("Invalid ticket_number (must contain digits)")

    if raw.get("ticket_series"):
        ticket_series = str(raw.get("ticket_series")).strip().upper()

    prize_amount = str(raw.get("prize_amount") or raw.get("amount") or "").strip()
    source_url = str(raw.get("source_url") or "").strip()
    verification_status = str(raw.get("verification_status") or "verified").strip().lower()
    if verification_status not in ("verified", "unverified", "pending"):
        verification_status = "unverified"

    return {
        "draw_date": draw_date,
        "lottery_name": lottery_name,
        "draw_number": draw_number,
        "prize_category": prize_category,
        "ticket_number": ticket_number,
        "ticket_series": ticket_series,
        "four_digit": four_digit,
        "prize_amount": prize_amount,
        "source_url": source_url,
        "verification_status": verification_status,
        "is_valid": len(errors) == 0,
        "errors": errors,
    }


def parse_csv_bytes(content: bytes) -> List[Dict[str, Any]]:
    df = pd.read_csv(io.BytesIO(content), dtype=str, keep_default_na=False)
    df.columns = [c.strip().lower().replace(" ", "_") for c in df.columns]
    return df.to_dict(orient="records")


def parse_excel_bytes(content: bytes) -> List[Dict[str, Any]]:
    df = pd.read_excel(io.BytesIO(content), dtype=str, keep_default_na=False)
    df.columns = [str(c).strip().lower().replace(" ", "_") for c in df.columns]
    return df.to_dict(orient="records")


def parse_json_bytes(content: bytes) -> List[Dict[str, Any]]:
    data = json.loads(content.decode("utf-8"))
    if isinstance(data, dict) and "records" in data:
        data = data["records"]
    if not isinstance(data, list):
        raise ValueError("JSON must be an array of result objects or an object with a 'records' array")
    return data


def extract_text_from_pdf_bytes(content: bytes) -> str:
    text_parts = []
    try:
        with pdfplumber.open(io.BytesIO(content)) as pdf:
            for page in pdf.pages:
                t = page.extract_text()
                if t:
                    text_parts.append(t)
    except Exception:
        pass

    if not text_parts:
        reader = PdfReader(io.BytesIO(content))
        for page in reader.pages:
            t = page.extract_text()
            if t:
                text_parts.append(t)

    return "\n".join(text_parts)


def parse_kerala_lottery_pdf_bytes(content: bytes, source_url: str = "", default_scheme: str = "") -> List[Dict[str, Any]]:
    """
    Parse official Kerala State Lottery PDF layout into normalized result records.
    """
    text = extract_text_from_pdf_bytes(content)
    if not text.strip():
        raise ValueError("No extractable text found in PDF")

    lines = [re.sub(r"\s+", " ", ln).strip() for ln in text.splitlines() if ln.strip()]
    full_text = "\n".join(lines)

    # Detect draw date
    draw_date = None
    date_match = re.search(r"(\d{2}[/-]\d{2}[/-]\d{4})", full_text)
    if date_match:
        draw_date = normalize_date(date_match.group(1))

    # Detect draw number (e.g., SS-412, KN-530, KR-660, BR-98)
    draw_number = ""
    draw_no_match = re.search(r"\b([A-Z]{2,4}-\d{1,5})\b", full_text)
    if draw_no_match:
        draw_number = draw_no_match.group(1)

    # Detect lottery name
    lottery_name = default_scheme or ""
    header_sample = " ".join(lines[:10]).lower()
    for key, val in SCHEME_ALIASES.items():
        if len(key) > 2 and key in header_sample:
            lottery_name = val
            break
    if not lottery_name and draw_number:
        prefix = draw_number.split("-")[0].lower()
        lottery_name = SCHEME_ALIASES.get(prefix, "Special Bumper")
    if not lottery_name:
        lottery_name = "Special Bumper"

    records: List[Dict[str, Any]] = []
    current_prize = None
    current_amount = ""

    prize_header_re = re.compile(
        r"(1st|2nd|3rd|4th|5th|6th|7th|first|second|third|fourth|fifth|sixth|seventh|consolation)\s+prize"
        r"(?:\s*[-:]?\s*(?:rs\.?|₹)?\s*([\d,]+/?-?))?",
        re.IGNORECASE,
    )
    full_ticket_re = re.compile(r"\b([A-Z]{2}\s+\d{6})\b")
    four_digit_re = re.compile(r"\b(\d{4})\b")

    for line in lines:
        pm = prize_header_re.search(line)
        if pm:
            current_prize = normalize_prize_category(pm.group(1))
            current_amount = (pm.group(2) or "").replace("/-", "").strip()

        if not current_prize:
            continue

        # Extract 6-digit series tickets first
        series_tickets = full_ticket_re.findall(line)
        if series_tickets:
            for tk in series_tickets:
                records.append({
                    "draw_date": draw_date,
                    "lottery_name": lottery_name,
                    "draw_number": draw_number or f"AUTO-{draw_date or 'UNKNOWN'}",
                    "prize_category": current_prize,
                    "ticket_number": tk,
                    "prize_amount": current_amount,
                    "source_url": source_url,
                    "verification_status": "verified" if source_url else "unverified",
                })
            continue

        # For 4th-7th prizes (or consolation), extract 4-digit numbers
        if current_prize in ("fourth", "fifth", "sixth", "seventh"):
            # Avoid picking up years like 2025/2026 from header lines
            if prize_header_re.search(line) and "ended" in line.lower():
                continue
            nums = four_digit_re.findall(line)
            for num in nums:
                # Filter out obvious years if on a date line
                if date_match and num in date_match.group(1):
                    continue
                records.append({
                    "draw_date": draw_date,
                    "lottery_name": lottery_name,
                    "draw_number": draw_number or f"AUTO-{draw_date or 'UNKNOWN'}",
                    "prize_category": current_prize,
                    "ticket_number": num,
                    "prize_amount": current_amount,
                    "source_url": source_url,
                    "verification_status": "verified" if source_url else "unverified",
                })

    return records


def preview_records(raw_records: List[Dict[str, Any]]) -> Dict[str, Any]:
    db = get_db()
    preview = []
    valid_count = 0
    duplicate_count = 0
    invalid_count = 0

    for idx, raw in enumerate(raw_records):
        norm = validate_and_normalize_record(raw)
        is_duplicate = False
        if norm["is_valid"]:
            existing = db.lottery_results.find_one({
                "draw_date": norm["draw_date"],
                "lottery_name": norm["lottery_name"],
                "draw_number": norm["draw_number"],
                "prize_category": norm["prize_category"],
                "ticket_number": norm["ticket_number"],
            })
            if existing:
                is_duplicate = True
                duplicate_count += 1
            else:
                valid_count += 1
        else:
            invalid_count += 1

        preview.append({
            "row_index": idx + 1,
            **norm,
            "is_duplicate": is_duplicate,
        })

    return {
        "total": len(preview),
        "valid_new": valid_count,
        "duplicates": duplicate_count,
        "invalid": invalid_count,
        "records": preview,
    }


def commit_records(
    raw_records: List[Dict[str, Any]],
    source_type: str,
    filename: str = "",
    source_url: str = "",
) -> Dict[str, Any]:
    db = get_db()
    now_iso = datetime.now(timezone.utc).isoformat()

    inserted_results = 0
    duplicate_results = 0
    invalid_results = 0
    errors: List[str] = []
    draws_touched = set()

    for idx, raw in enumerate(raw_records):
        norm = validate_and_normalize_record(raw)
        if not norm["is_valid"]:
            invalid_results += 1
            errors.append(f"Row {idx + 1}: {', '.join(norm['errors'])}")
            continue

        # Upsert draw document
        draw_key = {
            "lottery_name": norm["lottery_name"],
            "draw_number": norm["draw_number"],
            "draw_date": norm["draw_date"],
        }
        draw_doc = db.lottery_draws.find_one(draw_key)
        if draw_doc is None:
            res = db.lottery_draws.insert_one({
                **draw_key,
                "source_url": norm["source_url"] or source_url,
                "verification_status": norm["verification_status"],
                "prize_amounts": {norm["prize_category"]: norm["prize_amount"]} if norm["prize_amount"] else {},
                "ticket_series": [norm["ticket_series"]] if norm["ticket_series"] else [],
                "created_at": now_iso,
                "updated_at": now_iso,
            })
            draw_id = str(res.inserted_id)
        else:
            draw_id = str(draw_doc["_id"])
            updates: Dict[str, Any] = {"updated_at": now_iso}
            if norm["prize_amount"]:
                prize_amounts = draw_doc.get("prize_amounts", {})
                prize_amounts[norm["prize_category"]] = norm["prize_amount"]
                updates["prize_amounts"] = prize_amounts
            if norm["ticket_series"]:
                series_list = set(draw_doc.get("ticket_series", []))
                series_list.add(norm["ticket_series"])
                updates["ticket_series"] = sorted(series_list)
            db.lottery_draws.update_one({"_id": draw_doc["_id"]}, {"$set": updates})

        draws_touched.add(draw_id)

        try:
            db.lottery_results.insert_one({
                "draw_id": draw_id,
                "draw_date": norm["draw_date"],
                "lottery_name": norm["lottery_name"],
                "draw_number": norm["draw_number"],
                "prize_category": norm["prize_category"],
                "prize_amount": norm["prize_amount"],
                "ticket_number": norm["ticket_number"],
                "ticket_series": norm["ticket_series"],
                "four_digit": norm["four_digit"],
                "source_url": norm["source_url"] or source_url,
                "verification_status": norm["verification_status"],
                "created_at": now_iso,
            })
            inserted_results += 1
        except DuplicateKeyError:
            duplicate_results += 1

    status = "success" if inserted_results > 0 or duplicate_results > 0 else "failed"
    db.import_logs.insert_one({
        "source_type": source_type,
        "filename": filename,
        "source_url": source_url,
        "total_records": len(raw_records),
        "inserted_records": inserted_results,
        "duplicate_records": duplicate_results,
        "invalid_records": invalid_results,
        "draws_affected": len(draws_touched),
        "status": status,
        "errors": errors[:25],
        "created_at": now_iso,
    })

    if inserted_results > 0:
        invalidate_analysis_cache(db)

    return {
        "status": status,
        "total_records": len(raw_records),
        "inserted_records": inserted_results,
        "duplicate_records": duplicate_results,
        "invalid_records": invalid_results,
        "draws_affected": len(draws_touched),
        "errors": errors[:25],
    }
