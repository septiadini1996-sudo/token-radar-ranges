# Token Radar: 758-Protocol Ledger, Token-Odds Brier 0.205, LOO 0.58 — Value Ranges Graded by Coverage, Verdicts Struck at P25

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/septiadini1996-sudo/token-radar-ranges/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/septiadini1996-sudo/token-radar-ranges/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

**Every protocol in the sealed DefiLlama snapshot, accounted for and ranked — and this edition prints
each value with its own error range, then prices each farm verdict at the range's cautious end.** The
snapshot holds 758 protocols. 416 already record a token.
144 are excluded by class: centralized-exchange products, liquid staking, bridges, restaked and wrapped
products — tokens of tokens, not launches. That leaves **198 pre-token protocols** to rank, and the
ledger is printed in the dossier so the accounting can be checked line by line.

## The value model

The 416 that already trade are the evidence. The **128** of them with both a TVL and a market cap train
the model: log₁₀ market cap = **3.0247 + 0.5223 × log₁₀ TVL** plus a per-category offset — the category's
mean residual, shrunk toward zero by n/(n+4). Graded honestly, out of sample:

- **Leave-one-out median |log₁₀ error| 0.5806**, over all 128 refits.
- Walk-forward: fit on small TVL, test on large — **0.6362**; fit on large, test on small — **0.5957**.
- β on TVL does the heavy lifting (LOO 0.7407 → 0.5697 on its own). Category offsets cost a little LOO
  (0.5806) and buy a lot of extrapolation in the direction a radar predicts. A class penalty was tested
  and **rejected**: it worsens LOO to 0.5952 and splits both ways.
- Only **18 of the 198 board rows (9.1%)** are priced by the pooled line alone; the rest carry a
  category multiple the market itself demonstrated.

## The ranges — every value with its error, graded by coverage

A point value without its error is a claim the model never earned. The same leave-one-out run that
grades the value model also yields its **signed residuals** on the 128 traded comps. Split by TVL
tercile (bands of 43 / 42 / 43 comps, edges at $12.2M and $79.4M of TVL), each band's residual
quantiles shift a board row's point value into a **P25–P75 launch-value range** — a ×11–14 span,
because that is how wide the model's own out-of-sample errors are. The intervals are
then graded the same way the models are: on the 128 comps, each bracketed by a model that never saw
it, the 50% intervals held the actual market cap **48.4%** of the time and the 80% intervals
**76.6%** — measured at run time and printed on frame 1 and in the evidence frame, never asserted.
A range whose coverage failed would print its failure in the same place.

## The token-odds model

Ranking value is not the same as ever launching. A logistic regression over all **758** protocols —
log TVL, age, chain count, 7-day change, the category's own token rate (re-fit inside every fold), and
a penalty flag for the wrapped / staked / exchange classes — grades at **leave-one-out Brier 0.2050**
against the base rate's 0.2483, a 17.4% improvement earned almost entirely by the category token rate;
the class penalty adds nearly nothing on top of it, and the evidence frame says so. Each board row's
odds are this model, fit on the whole universe, read off its own record.

## The verdicts — priced net, at the range's cautious end

The net edition priced each verdict from the row's own farm plan, at the point implied value. This
edition keeps the plan, the gas schedule, the fees and the lines — and strikes the verdict at the
**P25 implied value**, the low end of the row's own range:

- **Expected** = token odds × **0.001%** of the P25 implied value — the share of a launch one small
  plan is priced against, printed as a parameter, the same for every row.
- **Gas** is priced by the plan chain's class: **Ethereum dearest** (fund $6, weekly action $12, $4 a
  week, claim $3), **Solana cheapest** ($1 / $2 / $1 / $1), every other chain on the standard schedule
  ($3 / $6–$8 / $2 / $1). The plan's five steps print their own gas, minutes and capital.
- **Fees** = a **0.5% round-trip fee** on the plan's capital ($50–$250 by TVL tier).
- **Net per hour** = (expected − gas − fees) over the plan's active minutes — setup, weekly actions
  and reviews, and the claim.

**Farm ≥ $25/h, Thin ≥ $5/h, else Skip.** Struck at P25, the result is **Farm 3 · Thin 17 · Skip 178**
(the point-priced arithmetic would say 22 / 60 / 116 — the difference is the price of the model's own
uncertainty, and this edition pays it). 47 of the 50 highest-valued rows are not Farm at the cautious
end. The three that still clear the line: Polymarket International (#3, 63.9% odds, $77.82/h),
Steakhouse Financial (#2, $34.24/h) and Bitfi Basis (#6, 70.1% odds, $33.53/h). The top row, Sentora
Curator — $132.0M point value, but only 18.9% token odds and a P25 of $42.3M — falls to Thin at
$14.78/h. Every row's detail view prints the whole computation: the range, the odds, gross, gas,
fees, active minutes, net.

## The dossier

Frame 1 carries three strips before the board: the **ledger** (758 = 198 + 416 + 144, with every
excluded class counted), the **integrity strip** (the entry rebuilds board and dossier twice in-process
from the sealed snapshot and prints their sha256 checksums — byte-identical, or the build fails), and
the **evidence strip** (β 0.5223, LOO 0.5806, Brier 0.2050, the ranges' measured coverage — 48.4%
at the 50% interval, 76.6% at the 80% — and the P25 verdict counts). Behind the board: a
detail view per protocol with the value decomposition term by term, its P25–P75 range and the
verdict arithmetic line by line, the two ablation tables, the range band table, the ledger frame,
and the model printed against the market on the 24 largest traded comps — errors included.

## Run it

```bash
node main.ts --input <path-to-snapshot.json>
```

Node 22, no dependencies, no network. It writes `board.json`, `data.js`, the dashboard and the
screenshots to the output directory (`MAKEFUN_OUTPUT_DIR` or `./out`), and refuses to print a board
that fails its own gate.
