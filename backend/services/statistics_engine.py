from collections import Counter
from typing import Any, Dict, List, Optional
import numpy as np
import pandas as pd
from scipy.stats import chisquare

from config import LOTTERY_SCHEMES, PRIZE_CATEGORIES
from db import get_db


def _load_results_df(
    lottery_name: Optional[str] = None,
    prize_category: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
) -> pd.DataFrame:
    db = get_db()
    query: Dict[str, Any] = {}
    if lottery_name and lottery_name != "all":
        query["lottery_name"] = lottery_name
    if prize_category and prize_category != "all":
        query["prize_category"] = prize_category
    if start_date or end_date:
        date_q: Dict[str, str] = {}
        if start_date:
            date_q["$gte"] = start_date
        if end_date:
            date_q["$lte"] = end_date
        query["draw_date"] = date_q

    cursor = db.lottery_results.find(query, {"_id": 0})
    rows = list(cursor)
    if not rows:
        return pd.DataFrame(
            columns=[
                "draw_id",
                "draw_date",
                "lottery_name",
                "draw_number",
                "prize_category",
                "prize_amount",
                "ticket_number",
                "ticket_series",
                "four_digit",
                "verification_status",
            ]
        )

    df = pd.DataFrame(rows)
    df["four_digit"] = df["four_digit"].astype(str).str.zfill(4)
    df = df[df["four_digit"].str.match(r"^\d{4}$", na=False)].copy()
    return df


def _digit_vector(four_digits: pd.Series) -> np.ndarray:
    counts = np.zeros(10, dtype=np.int64)
    if four_digits.empty:
        return counts
    joined = "".join(four_digits.tolist())
    for ch in joined:
        counts[int(ch)] += 1
    return counts


def _is_sequential(s: str) -> bool:
    d = [int(c) for c in s]
    return all(d[i + 1] - d[i] == 1 for i in range(3))


def _is_reverse_sequential(s: str) -> bool:
    d = [int(c) for c in s]
    return all(d[i] - d[i + 1] == 1 for i in range(3))


def compute_dashboard_summary() -> Dict[str, Any]:
    db = get_db()
    total_draws = db.lottery_draws.count_documents({})
    df = _load_results_df()

    if df.empty:
        return {
            "empty": True,
            "total_draws": total_draws,
            "total_results": 0,
            "total_schemes": 0,
            "date_range": {"min": None, "max": None},
            "latest_draw": None,
            "most_frequent_digit": None,
            "least_frequent_digit": None,
            "most_frequent_two_digit_ending": None,
            "most_frequent_three_digit_ending": None,
            "charts": {
                "digit_frequency": [],
                "monthly_distribution": [],
                "lottery_distribution": [],
                "prize_distribution": [],
                "odd_even_distribution": [],
                "last_two_digit_frequency": [],
            },
        }

    total_results = int(len(df))
    schemes = sorted(df["lottery_name"].dropna().unique().tolist())
    date_min = str(df["draw_date"].min())
    date_max = str(df["draw_date"].max())

    latest_draw_doc = db.lottery_draws.find_one({}, {"_id": 0}, sort=[("draw_date", -1), ("created_at", -1)])

    # Digit frequency
    d_counts = _digit_vector(df["four_digit"])
    total_digits = int(d_counts.sum()) or 1
    digit_freq = [
        {
            "digit": str(i),
            "count": int(d_counts[i]),
            "percentage": round(float(d_counts[i]) * 100.0 / total_digits, 2),
        }
        for i in range(10)
    ]
    most_idx = int(np.argmax(d_counts))
    least_idx = int(np.argmin(d_counts))

    # Last 2 & Last 3 endings
    last2 = df["four_digit"].str[-2:]
    last3 = df["four_digit"].str[-3:]
    l2_counts = last2.value_counts()
    l3_counts = last3.value_counts()

    most_2 = {"ending": str(l2_counts.index[0]), "count": int(l2_counts.iloc[0])} if not l2_counts.empty else None
    most_3 = {"ending": str(l3_counts.index[0]), "count": int(l3_counts.iloc[0])} if not l3_counts.empty else None

    # Monthly distribution
    months = df["draw_date"].str.slice(0, 7).value_counts().sort_index()
    monthly_dist = [{"month": str(k), "count": int(v)} for k, v in months.items()]

    # Lottery distribution
    lot_counts = df["lottery_name"].value_counts()
    lottery_dist = [{"lottery_name": str(k), "count": int(v)} for k, v in lot_counts.items()]

    # Prize distribution
    prize_counts = df["prize_category"].value_counts()
    prize_dist = [
        {"prize_category": p, "count": int(prize_counts.get(p, 0))}
        for p in PRIZE_CATEGORIES
        if prize_counts.get(p, 0) > 0
    ]

    # Odd / even digit distribution
    odd_digits = sum(int(d_counts[i]) for i in (1, 3, 5, 7, 9))
    even_digits = sum(int(d_counts[i]) for i in (0, 2, 4, 6, 8))
    odd_even_dist = [
        {"label": "Odd Digits (1,3,5,7,9)", "count": odd_digits},
        {"label": "Even Digits (0,2,4,6,8)", "count": even_digits},
    ]

    last_two_top = [
        {"ending": str(k), "count": int(v)}
        for k, v in l2_counts.head(15).items()
    ]

    return {
        "empty": False,
        "total_draws": total_draws,
        "total_results": total_results,
        "total_schemes": len(schemes),
        "schemes": schemes,
        "date_range": {"min": date_min, "max": date_max},
        "latest_draw": latest_draw_doc,
        "most_frequent_digit": {"digit": str(most_idx), "count": int(d_counts[most_idx])},
        "least_frequent_digit": {"digit": str(least_idx), "count": int(d_counts[least_idx])},
        "most_frequent_two_digit_ending": most_2,
        "most_frequent_three_digit_ending": most_3,
        "charts": {
            "digit_frequency": digit_freq,
            "monthly_distribution": monthly_dist,
            "lottery_distribution": lottery_dist,
            "prize_distribution": prize_dist,
            "odd_even_distribution": odd_even_dist,
            "last_two_digit_frequency": last_two_top,
        },
    }


def compute_full_statistics(
    lottery_name: Optional[str] = None,
    prize_category: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
) -> Dict[str, Any]:
    df = _load_results_df(lottery_name, prize_category, start_date, end_date)
    if df.empty:
        return {"empty": True, "sample_size": 0}

    n = len(df)
    digits_vec = _digit_vector(df["four_digit"])
    total_digits = int(digits_vec.sum()) or 1

    # A. Digit Frequency + Chi-square uniformity test
    expected = np.full(10, total_digits / 10.0)
    chi_stat, chi_p = chisquare(digits_vec, f_exp=expected)
    digit_frequency = [
        {
            "digit": str(i),
            "count": int(digits_vec[i]),
            "percentage": round(float(digits_vec[i]) * 100.0 / total_digits, 2),
        }
        for i in range(10)
    ]

    # Lottery-wise digit frequency
    lottery_wise = {}
    for scheme, grp in df.groupby("lottery_name"):
        v = _digit_vector(grp["four_digit"])
        s = int(v.sum()) or 1
        lottery_wise[str(scheme)] = [
            {"digit": str(i), "count": int(v[i]), "percentage": round(float(v[i]) * 100.0 / s, 2)}
            for i in range(10)
        ]

    # Prize-wise digit frequency
    prize_wise = {}
    for pcat, grp in df.groupby("prize_category"):
        v = _digit_vector(grp["four_digit"])
        s = int(v.sum()) or 1
        prize_wise[str(pcat)] = [
            {"digit": str(i), "count": int(v[i]), "percentage": round(float(v[i]) * 100.0 / s, 2)}
            for i in range(10)
        ]

    # B. Positional Frequency (4 x 10 matrix)
    pos_names = ["thousands", "hundreds", "tens", "units"]
    positional_counts = np.zeros((4, 10), dtype=np.int64)
    for idx in range(4):
        col = df["four_digit"].str[idx].astype(int)
        vc = col.value_counts()
        for d_val, cnt in vc.items():
            positional_counts[idx, int(d_val)] = int(cnt)

    positional_frequency = {
        pos_names[i]: [
            {
                "digit": str(d),
                "count": int(positional_counts[i, d]),
                "percentage": round(float(positional_counts[i, d]) * 100.0 / n, 2),
            }
            for d in range(10)
        ]
        for i in range(4)
    }
    heatmap_matrix = positional_counts.tolist()  # rows: thousands..units, cols: 0..9

    # C. Ending patterns
    last1 = df["four_digit"].str[-1:].value_counts()
    last2 = df["four_digit"].str[-2:].value_counts()
    last3 = df["four_digit"].str[-3:].value_counts()

    repeated_2_endings = [
        {"ending": f"{d}{d}", "count": int(last2.get(f"{d}{d}", 0))}
        for d in range(10)
    ]
    repeated_3_endings = [
        {"ending": f"{d}{d}{d}", "count": int(last3.get(f"{d}{d}{d}", 0))}
        for d in range(10)
    ]

    # D. Combination patterns
    nums = df["four_digit"].tolist()
    repeated_pairs = []
    repeated_triplets = []
    doubles = []
    triples = []
    sequential = []
    reverse_seq = []
    palindromes = []
    unique_digit_nums = []

    for num in nums:
        c = Counter(num)
        max_freq = max(c.values())
        if len(c) == 4:
            unique_digit_nums.append(num)
        if max_freq >= 2:
            doubles.append(num)
        if max_freq >= 3:
            triples.append(num)
            repeated_triplets.append(num)
        if num[:2] == num[2:] or (len(c) == 2 and sorted(c.values()) == [2, 2]):
            repeated_pairs.append(num)
        if _is_sequential(num):
            sequential.append(num)
        if _is_reverse_sequential(num):
            reverse_seq.append(num)
        if num == num[::-1]:
            palindromes.append(num)

    combination_patterns = {
        "repeated_pairs": {"count": len(repeated_pairs), "percentage": round(len(repeated_pairs) * 100.0 / n, 2), "examples": sorted(set(repeated_pairs))[:20]},
        "repeated_triplets": {"count": len(repeated_triplets), "percentage": round(len(repeated_triplets) * 100.0 / n, 2), "examples": sorted(set(repeated_triplets))[:20]},
        "doubles": {"count": len(doubles), "percentage": round(len(doubles) * 100.0 / n, 2), "examples": sorted(set(doubles))[:20]},
        "triples": {"count": len(triples), "percentage": round(len(triples) * 100.0 / n, 2), "examples": sorted(set(triples))[:20]},
        "sequential": {"count": len(sequential), "percentage": round(len(sequential) * 100.0 / n, 2), "examples": sorted(set(sequential))[:20]},
        "reverse_sequential": {"count": len(reverse_seq), "percentage": round(len(reverse_seq) * 100.0 / n, 2), "examples": sorted(set(reverse_seq))[:20]},
        "palindromes": {"count": len(palindromes), "percentage": round(len(palindromes) * 100.0 / n, 2), "examples": sorted(set(palindromes))[:20]},
        "unique_digits": {"count": len(unique_digit_nums), "percentage": round(len(unique_digit_nums) * 100.0 / n, 2), "examples": sorted(set(unique_digit_nums))[:20]},
    }

    # E. Other statistics
    odd_counts_per_num = [sum(1 for ch in num if int(ch) % 2 == 1) for num in nums]
    odd_pattern_vc = Counter(odd_counts_per_num)
    odd_even_patterns = [
        {"label": f"{k} Odd / {4 - k} Even", "odd_digits": k, "count": int(odd_pattern_vc.get(k, 0))}
        for k in range(5)
    ]

    digit_sums = [sum(int(ch) for ch in num) for num in nums]
    sum_vc = Counter(digit_sums)
    digit_sum_distribution = [
        {"sum": s, "count": int(sum_vc.get(s, 0))}
        for s in range(min(digit_sums), max(digit_sums) + 1)
    ]
    digit_sum_summary = {
        "mean": round(float(np.mean(digit_sums)), 2),
        "std": round(float(np.std(digit_sums)), 2),
        "median": round(float(np.median(digit_sums)), 2),
        "min": int(min(digit_sums)),
        "max": int(max(digit_sums)),
    }

    monthly_vc = df["draw_date"].str.slice(0, 7).value_counts().sort_index()
    monthly_frequency = [{"month": str(k), "count": int(v)} for k, v in monthly_vc.items()]

    num_vc = df["four_digit"].value_counts()
    repeated_numbers = [
        {"four_digit": str(k), "count": int(v)}
        for k, v in num_vc[num_vc > 1].head(30).items()
    ]

    # Similarities between prize categories (cosine similarity on 0-9 digit vectors)
    prize_vectors = {}
    for pcat, grp in df.groupby("prize_category"):
        vec = _digit_vector(grp["four_digit"]).astype(float)
        norm = np.linalg.norm(vec)
        prize_vectors[str(pcat)] = vec / norm if norm > 0 else vec

    prize_similarities = []
    pcats = [p for p in PRIZE_CATEGORIES if p in prize_vectors]
    for i in range(len(pcats)):
        for j in range(i + 1, len(pcats)):
            p1, p2 = pcats[i], pcats[j]
            sim = float(np.dot(prize_vectors[p1], prize_vectors[p2]))
            prize_similarities.append({
                "prize_a": p1,
                "prize_b": p2,
                "cosine_similarity": round(sim, 4),
            })

    return {
        "empty": False,
        "sample_size": n,
        "chi_square_uniformity": {
            "statistic": round(float(chi_stat), 4),
            "p_value": round(float(chi_p), 4),
            "note": "Tests whether observed digit counts deviate from uniform 10% expectation.",
        },
        "digit_frequency": digit_frequency,
        "lottery_wise_digit_frequency": lottery_wise,
        "prize_wise_digit_frequency": prize_wise,
        "positional_frequency": positional_frequency,
        "heatmap": {
            "positions": ["Thousands", "Hundreds", "Tens", "Units"],
            "digits": [str(d) for d in range(10)],
            "matrix": heatmap_matrix,
            "overall": digits_vec.tolist(),
        },
        "ending_patterns": {
            "last_digit": [{"digit": str(d), "count": int(last1.get(str(d), 0))} for d in range(10)],
            "last_two_digits": [{"ending": str(k), "count": int(v)} for k, v in last2.head(25).items()],
            "last_three_digits": [{"ending": str(k), "count": int(v)} for k, v in last3.head(25).items()],
            "repeated_two_endings": repeated_2_endings,
            "repeated_three_endings": repeated_3_endings,
        },
        "combination_patterns": combination_patterns,
        "odd_even_patterns": odd_even_patterns,
        "digit_sum_distribution": digit_sum_distribution,
        "digit_sum_summary": digit_sum_summary,
        "monthly_frequency": monthly_frequency,
        "repeated_winning_numbers": repeated_numbers,
        "prize_similarities": prize_similarities,
    }


def compute_prize_wise_analysis(
    lottery_name: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
) -> Dict[str, Any]:
    df = _load_results_df(lottery_name, None, start_date, end_date)
    if df.empty:
        return {"empty": True, "prizes": {}}

    prizes: Dict[str, Any] = {}
    for pcat in PRIZE_CATEGORIES:
        sub = df[df["prize_category"] == pcat]
        if sub.empty:
            continue
        n = len(sub)
        dvec = _digit_vector(sub["four_digit"])
        total_d = int(dvec.sum()) or 1

        pos_matrix = np.zeros((4, 10), dtype=np.int64)
        for idx in range(4):
            vc = sub["four_digit"].str[idx].astype(int).value_counts()
            for dv, cnt in vc.items():
                pos_matrix[idx, int(dv)] = int(cnt)

        last2 = sub["four_digit"].str[-2:].value_counts().head(15)
        last3 = sub["four_digit"].str[-3:].value_counts().head(15)
        monthly = sub["draw_date"].str.slice(0, 7).value_counts().sort_index()
        repeated = sub["four_digit"].value_counts()
        repeated_list = [{"four_digit": str(k), "count": int(v)} for k, v in repeated[repeated > 1].head(15).items()]

        prizes[pcat] = {
            "count": n,
            "digit_frequency": [
                {"digit": str(i), "count": int(dvec[i]), "percentage": round(float(dvec[i]) * 100.0 / total_d, 2)}
                for i in range(10)
            ],
            "two_digit_endings": [{"ending": str(k), "count": int(v)} for k, v in last2.items()],
            "three_digit_endings": [{"ending": str(k), "count": int(v)} for k, v in last3.items()],
            "repeated_numbers": repeated_list,
            "positional_matrix": pos_matrix.tolist(),
            "monthly_distribution": [{"month": str(k), "count": int(v)} for k, v in monthly.items()],
        }

    # Comparison: First prize vs Lower prizes (4th-7th)
    first_df = df[df["prize_category"] == "first"]
    lower_df = df[df["prize_category"].isin(["fourth", "fifth", "sixth", "seventh"])]
    comparison = None
    if not first_df.empty and not lower_df.empty:
        v1 = _digit_vector(first_df["four_digit"]).astype(float)
        v2 = _digit_vector(lower_df["four_digit"]).astype(float)
        n1 = np.linalg.norm(v1)
        n2 = np.linalg.norm(v2)
        cos_sim = float(np.dot(v1, v2) / (n1 * n2)) if n1 > 0 and n2 > 0 else 0.0

        e1 = set(first_df["four_digit"].str[-2:].tolist())
        e2 = set(lower_df["four_digit"].str[-2:].tolist())
        jaccard = len(e1 & e2) / len(e1 | e2) if (e1 | e2) else 0.0

        comparison = {
            "first_count": int(len(first_df)),
            "lower_count": int(len(lower_df)),
            "digit_cosine_similarity": round(cos_sim, 4),
            "two_digit_ending_jaccard": round(jaccard, 4),
            "shared_two_digit_endings": sorted(e1 & e2)[:25],
            "first_digit_pct": [round(float(v1[i]) * 100.0 / (v1.sum() or 1), 2) for i in range(10)],
            "lower_digit_pct": [round(float(v2[i]) * 100.0 / (v2.sum() or 1), 2) for i in range(10)],
        }

    return {"empty": False, "prizes": prizes, "first_vs_lower": comparison}
