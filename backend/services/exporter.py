import io
from typing import Dict, List
import pandas as pd


EXPORT_COLUMNS = [
    "draw_date",
    "lottery_name",
    "draw_number",
    "prize_category",
    "ticket_number",
    "ticket_series",
    "four_digit",
    "prize_amount",
    "verification_status",
    "source_url",
]


def results_to_csv_bytes(rows: List[Dict]) -> bytes:
    df = pd.DataFrame(rows)
    for col in EXPORT_COLUMNS:
        if col not in df.columns:
            df[col] = ""
    df = df[EXPORT_COLUMNS].astype(str)
    buf = io.StringIO()
    df.to_csv(buf, index=False)
    return buf.getvalue().encode("utf-8")


def results_to_excel_bytes(rows: List[Dict]) -> bytes:
    df = pd.DataFrame(rows)
    for col in EXPORT_COLUMNS:
        if col not in df.columns:
            df[col] = ""
    df = df[EXPORT_COLUMNS].astype(str)
    buf = io.BytesIO()
    with pd.ExcelWriter(buf, engine="openpyxl") as writer:
        df.to_excel(writer, index=False, sheet_name="KeralaLotteryResults")
        ws = writer.sheets["KeralaLotteryResults"]
        # Force text format so leading zeros in ticket_number / four_digit stay preserved in Excel
        for row in ws.iter_rows(min_row=2, max_row=len(df) + 1):
            for cell in row:
                cell.number_format = "@"
    buf.seek(0)
    return buf.getvalue()
