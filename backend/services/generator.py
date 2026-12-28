import random
from typing import Any, Dict, List, Optional
import numpy as np
import pandas as pd

from db import get_db
from services.statistics_engine import _load_results_df, _digit_vector


def _has_consecutive_pair(s: str) -> bool:
    for i in range(3):
        if abs(int(s[i]) - int(s[i + 1])) == 1:
            return True
    return False


def _is_valid_candidate(s: str, allow_repeated: bool, allow_consecutive: bool) -> bool:
    if not allow_repeated and len(set(s)) < 4:
        return False
    if not allow_consecutive and _has_consecutive_pair(s):
        return False
    return True


def _build_scoring_tables(df: pd.DataFrame) -> Dict[str, Any]:
    n = len(df)
    d_vec = _digit_vector(df["four_digit"]).astype(float)
    d_probs = d_vec / (d_vec.sum() or 1.0)

    pos_probs = np.zeros((4, 10), dtype=float)
    for idx in range(4):
        vc = df["four_digit"].str[idx].astype(int).value_counts()
        for dv, cnt in vc.items():
            pos_probs[idx, int(dv)] = cnt / max(n, 1)

    last2_vc = df["four_digit"].str[-2:].value_counts().to_dict()
    last3_vc = df["four_digit"].str[-3:].value_counts().to_dict()

    digit_sums = [sum(int(c) for c in num) for num in df["four_digit"].tolist()]
    sum_vc = pd.Series(digit_sums).value_counts().to_dict() if digit_sums else {}
    mean_sum = float(np.mean(digit_sums)) if digit_sums else 18.0
    std_sum = float(np.std(digit_sums)) if digit_sums and np.std(digit_sums) > 0 else 5.5

    max_l2 = max(last2_vc.values()) if last2_vc else 1
    max_l3 = max(last3_vc.values()) if last3_vc else 1

    return {
        "n": n,
        "d_probs": d_probs,
        "pos_probs": pos_probs,
        "last2_vc": last2_vc,
        "last3_vc": last3_vc,
        "sum_vc": sum_vc,
        "mean_sum": mean_sum,
        "std_sum": std_sum,
        "max_l2": max_l2,
        "max_l3": max_l3,
    }


def _score_number(num: str, tables: Dict[str, Any], weights: Dict[str, float], method: str) -> Dict[str, Any]:
    digits = [int(c) for c in num]
    d_probs = tables["d_probs"]
    pos_probs = tables["pos_probs"]
    n = max(tables["n"], 1)

    digit_freq_raw = float(np.mean([d_probs[d] for d in digits])) * 10.0  # normalized ~1.0 at uniform
    pos_freq_raw = float(np.mean([pos_probs[i, digits[i]] for i in range(4)])) * 10.0

    l2 = num[-2:]
    l3 = num[-3:]
    l2_count = int(tables["last2_vc"].get(l2, 0))
    l3_count = int(tables["last3_vc"].get(l3, 0))
    ending_raw = 0.65 * (l2_count / max(tables["max_l2"], 1)) + 0.35 * (l3_count / max(tables["max_l3"], 1))

    d_sum = sum(digits)
    z = abs(d_sum - tables["mean_sum"]) / max(tables["std_sum"], 1.0)
    sum_fit_raw = float(np.exp(-0.5 * z * z))

    # Normalize components to 0-100 scale
    digit_score = min(100.0, round(digit_freq_raw * 65.0, 2))
    pos_score = min(100.0, round(pos_freq_raw * 65.0, 2))
    ending_score = min(100.0, round(ending_raw * 100.0, 2))
    sum_score = min(100.0, round(sum_fit_raw * 100.0, 2))

    if method == "frequency":
        total = digit_score
    elif method == "positional":
        total = pos_score
    elif method == "ending":
        total = ending_score
    elif method == "digit_sum":
        total = sum_score
    elif method == "random":
        total = round(random.uniform(40.0, 60.0), 2)
    else:
        w_d = weights.get("digit_frequency", 0.25)
        w_p = weights.get("positional_frequency", 0.30)
        w_e = weights.get("ending_frequency", 0.25)
        w_s = weights.get("digit_sum_fit", 0.20)
        w_sum = (w_d + w_p + w_e + w_s) or 1.0
        total = (w_d * digit_score + w_p * pos_score + w_e * ending_score + w_s * sum_score) / w_sum

    odd_cnt = sum(1 for d in digits if d % 2 == 1)
    hist_sim = round((digit_score * 0.35 + pos_score * 0.35 + ending_score * 0.30), 2)

    return {
        "four_digit": num,
        "score": round(float(total), 2),
        "digit_frequency_score": digit_score,
        "positional_frequency_score": pos_score,
        "ending_pattern_score": ending_score,
        "digit_sum": d_sum,
        "odd_even": f"{odd_cnt} Odd / {4 - odd_cnt} Even",
        "last_two": l2,
        "last_two_count": l2_count,
        "last_two_pct": round(l2_count * 100.0 / n, 2),
        "last_three": l3,
        "last_three_count": l3_count,
        "last_three_pct": round(l3_count * 100.0 / n, 2),
        "historical_similarity": hist_sim,
    }


def generate_candidates_from_df(
    df: pd.DataFrame,
    method: str = "combined",
    num_candidates: int = 10,
    allow_repeated_digits: bool = True,
    allow_consecutive_digits: bool = True,
    weights: Optional[Dict[str, float]] = None,
    seed: Optional[int] = None,
) -> List[Dict[str, Any]]:
    if seed is not None:
        random.seed(seed)

    pool = [
        f"{i:04d}"
        for i in range(10000)
        if _is_valid_candidate(f"{i:04d}", allow_repeated_digits, allow_consecutive_digits)
    ]
    if not pool:
        return []

    if df.empty or method == "random":
        chosen = random.sample(pool, min(num_candidates, len(pool)))
        tables = _build_scoring_tables(df) if not df.empty else None
        out = []
        for num in chosen:
            if tables:
                out.append(_score_number(num, tables, weights or {}, "random"))
            else:
                digits = [int(c) for c in num]
                odd_cnt = sum(1 for d in digits if d % 2 == 1)
                out.append({
                    "four_digit": num,
                    "score": 50.0,
                    "digit_frequency_score": 0.0,
                    "positional_frequency_score": 0.0,
                    "ending_pattern_score": 0.0,
                    "digit_sum": sum(digits),
                    "odd_even": f"{odd_cnt} Odd / {4 - odd_cnt} Even",
                    "last_two": num[-2:],
                    "last_two_count": 0,
                    "last_two_pct": 0.0,
                    "last_three": num[-3:],
                    "last_three_count": 0,
                    "last_three_pct": 0.0,
                    "historical_similarity": 0.0,
                })
        return out

    tables = _build_scoring_tables(df)
    w = weights or {
        "digit_frequency": 0.25,
        "positional_frequency": 0.30,
        "ending_frequency": 0.25,
        "digit_sum_fit": 0.20,
    }

    scored = [_score_number(num, tables, w, method) for num in pool]
    scored.sort(key=lambda x: x["score"], reverse=True)
    return scored[:num_candidates]


def generate_four_digit_intelligence(
    lottery_name: Optional[str] = None,
    prize_category: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    method: str = "combined",
    num_candidates: int = 10,
    allow_repeated_digits: bool = True,
    allow_consecutive_digits: bool = True,
) -> Dict[str, Any]:
    db = get_db()
    cfg = db.model_configurations.find_one({"config_name": "default"}) or {}
    weights = cfg.get("weights", {
        "digit_frequency": 0.25,
        "positional_frequency": 0.30,
        "ending_frequency": 0.25,
        "digit_sum_fit": 0.20,
    })

    df = _load_results_df(lottery_name, prize_category, start_date, end_date)
    candidates = generate_candidates_from_df(
        df=df,
        method=method,
        num_candidates=max(1, min(int(num_candidates), 50)),
        allow_repeated_digits=allow_repeated_digits,
        allow_consecutive_digits=allow_consecutive_digits,
        weights=weights,
    )

    return {
        "method": method,
        "sample_size": int(len(df)),
        "filters": {
            "lottery_name": lottery_name or "all",
            "prize_category": prize_category or "all",
            "start_date": start_date,
            "end_date": end_date,
            "allow_repeated_digits": allow_repeated_digits,
            "allow_consecutive_digits": allow_consecutive_digits,
        },
        "weights": weights,
        "candidates": candidates,
        "methodology": {
            "formula": "Score = w_digit * DigitFreq + w_pos * PositionalFreq + w_ending * EndingFreq + w_sum * DigitSumFit",
            "components": [
                "Digit Frequency (0-9): Measures how frequently the candidate's digits appeared in the selected historical window.",
                "Positional Frequency: Evaluates digit frequency at each specific position (Thousands, Hundreds, Tens, Units).",
                "Ending Pattern Frequency: Weights historical occurrence of the last 2 digits (65%) and last 3 digits (35%).",
                "Digit Sum Fit: Gaussian proximity to the historical mean digit sum.",
            ],
        },
        "disclaimer": (
            "IMPORTANT: Statistical ranking scores reflect historical frequency alignment only and are NOT winning "
            "probabilities. Fair lottery draws are independent random events; historical patterns cannot predict future outcomes."
        ),
    }
