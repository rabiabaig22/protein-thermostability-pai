# protein-thermostability-pai

Bayesian linear regression for protein thermostability prediction using amino acid composition and sequence length, with a focus on predictive uncertainty and model calibration.

**Live Dashboard:** [https://protein-thermostability-pai-yrze.vercel.app](https://protein-thermostability-pai-yrze.vercel.app)

---

## Research Question

How well can Bayesian linear regression predict protein melting temperatures ($T_m$) from sequence composition and length, and how reliable are its uncertainty estimates—especially for proteins that differ from the training distribution?

## Project Overview

This project uses protein sequence-derived features to predict melting temperature in degrees Celsius ($^\circ\text{C}$):
- Proportions of 19 standard amino acids (renormalized after filtering rare non-canonical `U` residues, with Leucine `L` excluded as the reference category).
- Log-transformed protein sequence length ($\ln L$).
- Bayesian linear regression estimated via **Gibbs sampling** ($\beta_0 \sim \mathcal{N}(50, 15^2)$, $\beta_j \sim \mathcal{N}(0, 2.5^2)$, $\sigma^2 \sim \text{Inv-Gamma}(a_0, b_0)$).
- Ordinary Least Squares (OLS) as a comparison baseline.

## Dataset

The project uses the [Meltome Atlas dataset](https://zenodo.org/records/24504578), partitioned into training ($N = 26{,}220$), validation ($N = 5{,}213$), and locked test ($N = 5{,}422$) splits.

> **Important:** Meltome Atlas temperatures are derived from cellular thermal profiling measurements and should not automatically be interpreted as intrinsic melting temperatures of purified proteins.

## Results

### Validation & Locked Test Performance

| Split | Metric | Bayesian Regression | OLS |
|---|---|---:|---:|
| **Validation** ($N=5{,}213$) | MAE ($^\circ\text{C}$) | 6.1075 | 6.1078 |
| **Validation** ($N=5{,}213$) | RMSE ($^\circ\text{C}$) | 8.3363 | 8.3365 |
| **Validation** ($N=5{,}213$) | $R^2$ | 0.1263 | 0.1262 |
| **Locked Test** ($N=5{,}422$) | MAE ($^\circ\text{C}$) | `[TEST_MAE]` | `[TEST_OLS_MAE]` |
| **Locked Test** ($N=5{,}422$) | RMSE ($^\circ\text{C}$) | `[TEST_RMSE]` | `[TEST_OLS_RMSE]` |
| **Locked Test** ($N=5{,}422$) | $R^2$ | `[TEST_R2]` | `[TEST_OLS_R2]` |

### Uncertainty Calibration Across Feature-Space Distance

- **Validation 90% Predictive Interval Coverage:** `90.20%` overall, dropping from **`96.63%`** in the closest feature-space distance quartile (Q1) to **`83.65%`** in the farthest quartile (Q4).
- **Locked Test 90% Predictive Interval Coverage:** `[TEST_COV]%` overall (`[TEST_Q1_COV]%` in Q1 vs. `[TEST_Q4_COV]%` in Q4).

These results demonstrate that marginal calibration in homoscedastic Bayesian linear regression can mask subgroup under-coverage for out-of-distribution sequences.

## Interactive Website

The React + TypeScript application ([protein-thermostability-pai-yrze.vercel.app](https://protein-thermostability-pai-yrze.vercel.app)) presents:
- Model performance and Meltome Atlas dataset overview.
- Predictive interval calibration diagnostics.
- Prediction error and coverage across feature-space distance quartiles.
- Posterior coefficient estimates and credible intervals.

## Technologies

- **Modeling & Analysis:** Python, NumPy, Pandas, SciPy, Scikit-learn
- **Frontend & Visualization:** React, TypeScript, Recharts, Vercel

## Sources

- [Meltome Atlas dataset, Zenodo](https://zenodo.org/records/24504578)
- [Meltome Atlas publication (*Nature Methods*)](https://doi.org/10.1038/s41592-023-01939-5)

## Acknowledgement

Developed as a final project for Stanford's **Probability for AI** course, Fall 2026.
