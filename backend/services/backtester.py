import math
from typing import Any, Dict, List, Optional
import numpy as np
import pandas as pd

from services.generator import generate_candidates_from_df
from services.statistics_engine import _load_results_df


def _wilson_ci(successes: int, trials: int, z: float = 1.96) -> List[float]:
    if trials == 0:
        return [0.0, 0.0]
    p = successes / trials
    denom = 1.0 + (z * z) / trials
    center = (p + (z * z) / (2.0 * trials)) / denom
    half = (z * math.sqrt((p * (1.0 - p) + (z * z) / (4.0 * trials)) / trials)) / denom
    return [round(max(0.0, center - half) * 100.0, 4), round(min(1.0, center + half) * 100.0, 4)]


def run_chronological_backtest(
    method: str = "combined",
    k: int = 10,
    lottery_name: Optional[str] = None,
    prize_category: Optional[str] = None,
    min_history_draws: int = 3,
    seed: int = 42,
) -> Dict[str, Any]:
    """
    Walk-forward chronological backtest.
    At each draw date t, only draws strictly before date t (< date_t) are visible to the generator.
    """
    df = _load_results_df(lottery_name, prize_category, None, None)
    if df.empty:
        return {
            "ok": False,
            "error": "No historical data available for backtesting. Import historical draws first.",
        }

    unique_dates = sorted(df["draw_date"].unique().tolist())
    if len(unique_dates) <= min_history_draws:
        return {
            "ok": False,
            "error": f"Need at least {min_history_draws + 1} distinct draw dates to run chronological backtesting (currently {len(unique_dates)}).",
        }

    eval_dates = unique_dates[min_history_draws:]
    k = max(1, min(int(k), 50))

    model_exact_hits = 0
    model_l2_hits = 0
    model_l3_hits = 0
    model_draw_any_exact = 0
    model_draw_any_l2 = 0

    rand_exact_hits = 0
    rand_l2_hits = 0
    rand_l3_hits = 0
    rand_draw_any_exact = 0
    rand_draw_any_l2 = 0

    total_candidate_trials = 0
    timeline: List[Dict[str, Any]] = []

    for idx, target_date in enumerate(eval_dates):
        # Strict chronological isolation: ONLY past draws
        train_df = df[df["draw_date"] < target_date]
        test_df = df[df["draw_date"] == target_date]

        actual_4d = set(test_df["four_digit"].tolist())
        actual_l2 = {x[-2:] for x in actual_4d}
        actual_l3 = {x[-3:] for x in actual_4d}

        model_cands = [
            c["four_digit"]
            for c in generate_candidates_from_df(train_df, method=method, num_candidates=k)
        ]
        rand_cands = [
            c["four_digit"]
            for c in generate_candidates_from_df(train_df, method="random", num_candidates=k, seed=seed + idx)
        ]

        m_ex = sum(1 for c in model_cands if c in actual_4d)
        m_l2 = sum(1 for c in model_cands if c[-2:] in actual_l2)
        m_l3 = sum(1 for c in model_cands if c[-3:] in actual_l3)

        r_ex = sum(1 for c in rand_cands if c in actual_4d)
        r_l2 = sum(1 for c in rand_cands if c[-2:] in actual_l2)
        r_l3 = sum(1 for c in rand_cands if c[-3:] in actual_l3)

        model_exact_hits += m_ex
        model_l2_hits += m_l2
        model_l3_hits += m_l3
        if m_ex > 0:
            model_draw_any_exact += 1
        if m_l2 > 0:
            model_draw_any_l2 += 1

        rand_exact_hits += r_ex
        rand_l2_hits += r_l2
        rand_l3_hits += r_l3
        if r_ex > 0:
            rand_draw_any_exact += 1
        if r_l2 > 0:
            rand_draw_any_l2 += 1

        total_candidate_trials += len(model_cands)

        timeline.append({
            "draw_date": target_date,
            "train_records": int(len(train_df)),
            "test_winners": int(len(actual_4d)),
            "model_exact_hits": m_ex,
            "model_l2_hits": m_l2,
            "random_exact_hits": r_ex,
            "random_l2_hits": r_l2,
        })

    num_eval_draws = len(eval_dates)
    denom = max(total_candidate_trials, 1)

    model_metrics = {
        "exact_match_rate_pct": round(model_exact_hits * 100.0 / denom, 4),
        "two_digit_ending_rate_pct": round(model_l2_hits * 100.0 / denom, 4),
        "three_digit_ending_rate_pct": round(model_l3_hits * 100.0 / denom, 4),
        "precision_at_k_exact_pct": round(model_exact_hits * 100.0 / denom, 4),
        "precision_at_k_two_digit_pct": round(model_l2_hits * 100.0 / denom, 4),
        "draw_hit_rate_exact_pct": round(model_draw_any_exact * 100.0 / num_eval_draws, 2),
        "draw_hit_rate_two_digit_pct": round(model_draw_any_l2 * 100.0 / num_eval_draws, 2),
        "exact_ci_95": _wilson_ci(model_exact_hits, total_candidate_trials),
        "two_digit_ci_95": _wilson_ci(model_l2_hits, total_candidate_trials),
    }

    random_metrics = {
        "exact_match_rate_pct": round(rand_exact_hits * 100.0 / denom, 4),
        "two_digit_ending_rate_pct": round(rand_l2_hits * 100.0 / denom, 4),
        "three_digit_ending_rate_pct": round(rand_l3_hits * 100.0 / denom, 4),
        "precision_at_k_exact_pct": round(rand_exact_hits * 100.0 / denom, 4),
        "precision_at_k_two_digit_pct": round(rand_l2_hits * 100.0 / denom, 4),
        "draw_hit_rate_exact_pct": round(rand_draw_any_exact * 100.0 / num_eval_draws, 2),
        "draw_hit_rate_two_digit_pct": round(rand_draw_any_l2 * 100.0 / num_eval_draws, 2),
        "exact_ci_95": _wilson_ci(rand_exact_hits, total_candidate_trials),
        "two_digit_ci_95": _wilson_ci(rand_l2_hits, total_candidate_trials),
    }

    outperforms_exact = model_metrics["exact_match_rate_pct"] > random_metrics["exact_match_rate_pct"]
    outperforms_l2 = model_metrics["two_digit_ending_rate_pct"] > random_metrics["two_digit_ending_rate_pct"]

    if not outperforms_exact and not outperforms_l2:
        honest_verdict = (
            f"The '{method}' statistical model did NOT outperform random selection on this historical sample "
            f"({num_eval_draws} evaluated draw dates, K={k}). This is consistent with fair independent lottery draws."
        )
    elif outperforms_exact:
        honest_verdict = (
            f"The '{method}' model had a slightly higher observed exact-match rate ({model_metrics['exact_match_rate_pct']}% "
            f"vs {random_metrics['exact_match_rate_pct']}% random), which may reflect sample variance. Check overlapping 95% confidence intervals."
        )
    else:
        honest_verdict = (
            f"The '{method}' model did not outperform random on exact matches, though 2-digit ending rate was "
            f"{model_metrics['two_digit_ending_rate_pct']}% vs {random_metrics['two_digit_ending_rate_pct']}% random. "
            f"Inspect 95% confidence intervals before drawing conclusions."
        )

    return {
        "ok": True,
        "method": method,
        "k": k,
        "evaluated_draws": num_eval_draws,
        "sample_size_trials": total_candidate_trials,
        "model_metrics": model_metrics,
        "random_metrics": random_metrics,
        "outperforms_random_exact": outperforms_exact,
        "outperforms_random_two_digit": outperforms_l2,
        "honest_verdict": honest_verdict,
        "timeline": timeline,
    }
