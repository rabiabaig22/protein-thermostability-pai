```markdown
# protein-thermostability-pai

Bayesian linear regression for protein thermostability prediction ($T_m$) using amino acid composition, with a focus on predictive uncertainty decomposition, interval calibration, and out-of-distribution (OOD) behavior.

**GitHub Repository:** [https://github.com/rabiabaig22/protein-thermostability-pai](https://github.com/rabiabaig22/protein-thermostability-pai)  
**Local Interactive Dashboard:** `http://localhost:5173/` (run locally via `npm run dev` or inside the Stanford Probability for AI sandbox)

---

## Research Question

How well can Bayesian linear regression predict protein melting temperatures ($T_m$) from primary sequence composition, and how reliable are its uncertainty estimates—especially for proteins that differ substantially from the training distribution?

---

## Project Overview

This project models protein melting temperatures in degrees Celsius ($^\circ\text{C}$) using:
- **Features ($\Phi \in \mathbb{R}^{N \times 20}$):** An intercept column plus standardized proportions of 19 standard amino acids (computed over the 20 canonical residues with Leucine `L` excluded as the reference category to prevent exact multicollinearity; training design matrix condition number $\kappa = 5.79$).
- **Bayesian Linear Regression:** Estimated via exact conjugate Gibbs sampling ($7,000$ iterations, $1,000$ burn-in, thinning by $2$, yielding $S = 3,000$ retained posterior draws) under Gaussian coefficient priors ($\boldsymbol{\beta} \sim \mathcal{N}(\boldsymbol{\mu}_0, \tau^2 \mathbf{I})$, $\tau = 2.5$) and an Inverse-Gamma noise variance prior ($\sigma^2 \sim \text{Inv-Gamma}(1, 1)$).
- **Frequentist Baseline:** Ordinary Least Squares (OLS) fitted on the identical standardized training design matrix.
- **Uncertainty & OOD Diagnostics:** Decomposition of predictive variance into epistemic (parameter) and aleatoric (observation) uncertainty, empirical coverage across nominal levels $\alpha \in [0.10, 0.95]$, Negative Log Predictive Density (NLPD), and Mahalanobis distance quartile stratification.

---

## Dataset

The project uses the **Meltome Atlas** dataset, partitioned into training ($N = 26,220$), validation ($N = 5,213$), and locked test ($N = 5,422$) splits. All standardization statistics and feature-space covariance matrices are fitted strictly on `train_meltome.csv` to prevent data leakage.

> **Important:** Meltome Atlas temperatures are derived from cellular thermal profiling measurements and should not automatically be interpreted as intrinsic melting temperatures of purified proteins. Auditing identical protein sequences in the training set ($471$ repeated sequence groups, $970$ total rows) reveals a median within-sequence $T_m$ range of $2.87\text{ }^\circ\text{C}$ ($2.51\text{ }^\circ\text{C}$ mean SD), establishing an irreducible experimental noise floor.

---

## Results

### Validation & Locked Test Performance

| Split | Metric | Bayesian Regression | OLS |
| :--- | :--- | :---: | :---: |
| **Validation ($N = 5,213$)** | MAE ($^\circ\text{C}$) | `6.0344` | `6.0349` |
| **Validation ($N = 5,213$)** | RMSE ($^\circ\text{C}$) | `8.3333` | `8.3335` |
| **Validation ($N = 5,213$)** | $R^2$ | `0.1196` | `0.1196` |
| **Locked Test ($N = 5,422$)** | MAE ($^\circ\text{C}$) | `5.9332` | `5.9337` |
| **Locked Test ($N = 5,422$)** | RMSE ($^\circ\text{C}$) | `8.0981` | `8.0982` |
| **Locked Test ($N = 5,422$)** | $R^2$ | `0.1271` | `0.1271` |

### Marginal Calibration & Proper Scoring (Locked Test, $N = 5,422$)

- **50% Predictive Interval Coverage:** `58.24%` (nominal `50.00%`; conservative inner coverage driven by leptokurtic biological residuals).
- **90% Predictive Interval Coverage:** `91.18%` (nominal `90.00%`; mean interval width `26.52 °C`).
- **Mean Calibration Gap ($\alpha \in [0.10, 0.95]$):** `0.0553` (validation: `0.0558`).
- **Mean Negative Log Predictive Density (NLPD):** `3.5105 nats`.
- **Variance Decomposition:** Mean epistemic SD is `0.2134 °C` while homoscedastic aleatoric SD ($\mathbb{E}[\sigma^2]^{1/2}$) is `8.0653 °C`, accounting for $>99.9\%$ of total predictive variance.

### Uncertainty Calibration Across Feature-Space Distance (Locked Test, $N = 5,422$)

| Distance Quartile | $N$ | Mean Mahalanobis $d_M$ | MAE ($^\circ\text{C}$) | RMSE ($^\circ\text{C}$) | Epistemic SD ($^\circ\text{C}$) | Total SD ($^\circ\text{C}$) | 50% PI Cov. | 90% PI Cov. |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Q1 (Closest)** | $1,356$ | `2.619` | `4.9195` | `6.4158` | `0.1397` | `8.0665` | `64.23%` | `95.94%` |
| **Q2** | $1,355$ | `3.440` | `5.2224` | `6.8846` | `0.1784` | `8.0672` | `62.14%` | `94.39%` |
| **Q3** | $1,355$ | `4.291` | `6.1801` | `8.5173` | `0.2194` | `8.0683` | `56.68%` | `90.48%` |
| **Q4 (Farthest)** | $1,356$ | `6.252` | `7.4104` | `10.0601` | `0.3162` | `8.0719` | `49.93%` | `83.92%` |

- **Validation 90% Predictive Interval Coverage:** `90.56%` overall, dropping from `96.01%` in Q1 to `83.27%` in Q4.
- **Locked Test 90% Predictive Interval Coverage:** `91.18%` overall, dropping from `95.94%` in Q1 to `83.92%` in Q4.
- **Key Takeaway:** Epistemic SD scales linearly with Mahalanobis distance from the training distribution ($r = 0.9991$, rising $2.26\times$ from Q1 to Q4), yet homoscedastic observation noise keeps total predictive SD nearly constant (`8.0665 °C` to `8.0719 °C`) while actual MAE increases by `50.6%`. Marginal calibration in homoscedastic Bayesian linear regression therefore masks systematic subgroup under-coverage for out-of-distribution sequences.

---

## Interactive Website & Local Setup

The offline React + TypeScript application (`src/App.tsx`) runs locally with zero external network calls:
- **Tab 1 — Held-Out Test Summary:** KPI strip and validation vs. locked test benchmark table.
- **Tab 2 — Calibration & Residuals:** Reliability curve across nominal coverage levels $\alpha \in [0.10, 0.95]$.
- **Tab 3 — OOD Distance Stratification:** Interactive Q1–Q4 Mahalanobis quartile inspector, coverage-vs.-MAE chart, and full quartile table.
- **Tab 4 — Probabilistic Model & Audit:** Duplicate-sequence noise floor audit, conjugate Gibbs sampler diagnostics, and future extensions.

### Run Locally
```bash
npm install
npm run dev

```

Open **[http://localhost:5173/](http://localhost:5173/)** in your browser. To validate bundle compliance (`<= 1 MB` code, zero network calls):

```bash
npm run check

```

---

## Repository Structure

```text
protein-thermostability-pai/
├── README.md
├── notebooks/
│   └── bayesian_meltome_tm.ipynb             # Full Gibbs sampler, diagnostics, validation & test evaluation
├── results/
│   ├── final_test_metrics.json               # Summary JSON of OLS and Bayesian test metrics
│   ├── test_distance_stratification.csv      # Q1–Q4 Mahalanobis distance stratification table
│   └── test_predictions_with_uncertainty.csv # Sequence-level test predictions, SDs, 90% PIs & distances (N=5,422)
├── src/
│   └── App.tsx                               # Interactive React + TypeScript dashboard (http://localhost:5173/)
└── package.json

```

---

## Technologies

* **Modeling & Analysis:** Python, NumPy, Pandas, SciPy, Scikit-learn, Jupyter
* **Frontend & Visualization:** React, TypeScript, Recharts, Vite

---

## Sources

* Meltome Atlas dataset, Zenodo
* Meltome Atlas publication (*Nature Methods*, Jarzab et al., 2020)

---

## Acknowledgement

Developed by **Rabia Waseem Baig** as a final project for Stanford's **Probability for AI** course, Fall 2026.

```

<FollowUp label="Want me to verify the exact files needed for your Stanford website upload?" query="Check which exact files from my project folder I need to select or zip for the Stanford website upload slot."/>

```
