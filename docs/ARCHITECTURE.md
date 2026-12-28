# Architecture & Methodology

## MongoDB Collections & Indexes
- `lottery_draws`: Draw metadata (`lottery_name`, `draw_number`, `draw_date`, `source_url`, `verification_status`, `prize_amounts`, `ticket_series`). Unique index on `(lottery_name, draw_number, draw_date)`.
- `lottery_results`: Individual winning ticket entries. Ticket numbers and `four_digit` values are stored strictly as strings to preserve leading zeros (e.g. `"0042"`). Unique index on `(draw_id, prize_category, ticket_number)`.
- `analysis_cache`: Cached dashboard summaries invalidated automatically on new imports or draw deletions.
- `import_logs`: Audit log of all PDF/CSV/Excel/JSON/Manual/Official URL imports.
- `model_configurations`: Scoring weights and default generator parameters.

## Statistical Engine & Backtesting
- **Chi-Square Uniformity Test:** Compares observed 0–9 digit counts against a uniform 10% expectation (`scipy.stats.chisquare`).
- **Positional Heatmap:** 4×10 matrix across Thousands, Hundreds, Tens, and Units positions.
- **Chronological Walk-Forward Backtesting:** At each evaluation date `t`, only draws with `draw_date < t` are visible to the candidate generator. Exact-match and 2-digit ending rates are reported alongside 95% Wilson confidence intervals and compared against a random baseline.
