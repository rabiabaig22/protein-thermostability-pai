
# Uncertainty-Aware Protein Thermostability Prediction

**Bayesian linear regression for protein melting temperature ($T_m$) prediction on the Meltome Atlas dataset ($N = 36,855$), exposing why marginal uncertainty calibration masks systematic failure on out-of-distribution sequences.**

[![GitHub Repository](https://img.shields.io/badge/GitHub-protein--thermostability--pai-181717?logo=github)](https://github.com/rabiabaig22/protein-thermostability-pai)
![Python](https://img.shields.io/badge/Python-NumPy%20%7C%20SciPy%20%7C%20Pandas-3776AB?logo=python&logoColor=white)
![Frontend](https://img.shields.io/badge/Dashboard-React%20%7C%20TypeScript%20%7C%20Recharts-3178C6?logo=typescript&logoColor=white)

![Project Banner](docs/figures/title_banner_16x9.png)
*Figure 1: Overview of the uncertainty-aware $T_m$ prediction pipeline and interactive diagnostic dashboard.*

---

## The Core Question

> **Can a well-calibrated Bayesian regression model actually warn us when a protein is too far from the training distribution to trust its $T_m$ prediction?**

Standard evaluation checks **marginal calibration**—whether a 90% predictive interval covers ~90% of test proteins on average. In biological machine learning, however, average coverage can look healthy while silently failing on the exact sequences we care about most: structurally or compositionally novel proteins.

This repository tests that gap using exact conjugate Gibbs sampling on **Meltome Atlas**, decomposing predictive variance into **epistemic** (parameter) and **aleatoric** (observation) uncertainty across Mahalanobis distance quartiles.

---

## The Story in Three Findings

1. **Irreducible Experimental Noise Floor:** Auditing identical protein sequences in `train_meltome.csv` (`471` repeated groups, `970` total rows) reveals a median within-sequence $T_m$ range of **`2.87 °C`** (`2.51 °C` mean SD)—setting a hard physical ceiling on point accuracy from sequence composition alone.
2. **Marginal Calibration Looks Great:** On the locked held-out test set ($N = 5,422$), Bayesian linear regression matches OLS point accuracy (`MAE 5.9332 °C` vs. `5.9337 °C`) and achieves **`91.18%`** overall coverage for nominal 90% predictive intervals.
3. **OOD Subgroups Silently Break:** When stratified by Mahalanobis distance from the training set, epistemic SD scales linearly with distance ($r = 0.9991$, rising $2.26\times$ from Q1 to Q4), **yet homoscedastic observation noise dominates ($>99.9\%$ of total variance)**. As a result, total predictive SD stays nearly flat (`8.0665 °C` $\rightarrow$ `8.0719 °C`) while actual MAE jumps **`50.6%`** and 90% interval coverage collapses from **`95.94%` (Q1)** down to **`83.92%` (Q4)**.

---

## Experimental Setup

### Dataset & Zero-Leakage Splits
We use the **Meltome Atlas** cellular thermal profiling dataset (`N = 36,855` total sequences):
* **Train:** `26,220` sequences (`train_meltome.csv`)
* **Validation:** `5,213` sequences (`val_meltome.csv`)
* **Locked Test:** `5,422` sequences (`test_meltome.csv`)

All feature standardization parameters and covariance matrices for Mahalanobis distance are fitted **strictly on `train_meltome.csv`**.

> *Note on interpretation:* Meltome Atlas $T_m$ values come from cellular thermal profiling (lysate/in-cell context) and should not be conflated with purified in-vitro protein melting temperatures.

### Model Formulation
* **Design Matrix ($\Phi \in \mathbb{R}^{N \times 20}$):** Intercept column plus standardized proportions of 19 canonical amino acids (Leucine `L` excluded as the reference category to prevent exact multicollinearity; training condition number $\kappa = 5.79$).
* **Bayesian Linear Regression (Gibbs Sampling):** Gaussian coefficient prior $\boldsymbol{\beta} \sim \mathcal{N}(\boldsymbol{\mu}_0, \tau^2 \mathbf{I})$ ($\tau = 2.5$) and Inverse-Gamma noise variance prior $\sigma^2 \sim \text{Inv-Gamma}(1, 1)$. Run for `7,000` iterations (`1,000` burn-in, thinning by `2`) to yield **$S = 3,000$** retained posterior draws.
* **Frequentist Baseline:** Ordinary Least Squares (OLS) fitted on the identical standardized training matrix.

---

## Quantitative Results

### 1. Validation & Locked Test Benchmarks

| Split | Metric | Bayesian Regression | OLS |
| :--- | :--- | :---: | :---: |
| **Validation ($N = 5,213$)** | MAE ($^\circ\text{C}$) | `6.0344` | `6.0349` |
| **Validation ($N = 5,213$)** | RMSE ($^\circ\text{C}$) | `8.3333` | `8.3335` |
| **Validation ($N = 5,213$)** | $R^2$ | `0.1196` | `0.1196` |
| **Locked Test ($N = 5,422$)** | MAE ($^\circ\text{C}$) | `5.9332` | `5.9337` |
| **Locked Test ($N = 5,422$)** | RMSE ($^\circ\text{C}$) | `8.0981` | `8.0982` |
| **Locked Test ($N = 5,422$)** | $R^2$ | `0.1271` | `0.1271` |

### 2. Marginal Calibration & Scoring (Locked Test, $N = 5,422$)

| Diagnostic | Value | Context |
| :--- | :---: | :--- |
| **50% PI Coverage** | `58.24%` | Nominal `50.00%` (conservative inner coverage from leptokurtic residuals) |
| **90% PI Coverage** | `91.18%` | Nominal `90.00%` (mean width: `26.52 °C`) |
| **Mean Calibration Gap ($\alpha \in [0.10, 0.95]$)** | `0.0553` | Validation: `0.0558` |
| **Mean NLPD** | `3.5105 nats` | Proper scoring rule across locked test set |
| **Mean Epistemic SD** | `0.2134 °C` | Parameter uncertainty |
| **Aleatoric SD ($\mathbb{E}[\sigma^2]^{1/2}$)** | `8.0653 °C` | Observation noise ($>99.9\%$ of total predictive variance) |

![Calibration Reliability Curve](docs/figures/calibration_curve.png)
*Figure 2: Empirical vs. nominal predictive interval coverage ($\alpha \in [0.10, 0.95]$). Marginal calibration appears conservative overall, hiding severe tail miscalibration by distance quartile.*

---

### 3. The Failure Mode: OOD Distance Stratification (Locked Test, $N = 5,422$)

| Distance Quartile | $N$ | Mean Mahalanobis $d_M$ | MAE ($^\circ\text{C}$) | RMSE ($^\circ\text{C}$) | Epistemic SD ($^\circ\text{C}$) | Total SD ($^\circ\text{C}$) | 50% PI Cov. | 90% PI Cov. |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Q1 (Closest)** | `1,356` | `2.619` | `4.9195` | `6.4158` | `0.1397` | `8.0665` | `64.23%` | `95.94%` |
| **Q2** | `1,355` | `3.440` | `5.2224` | `6.8846` | `0.1784` | `8.0672` | `62.14%` | `94.39%` |
| **Q3** | `1,355` | `4.291` | `6.1801` | `8.5173` | `0.2194` | `8.0683` | `56.68%` | `90.48%` |
| **Q4 (Farthest)** | `1,356` | `6.252` | `7.4104` | `10.0601` | `0.3162` | `8.0719` | `49.93%` | `83.92%` |

*(For reference, Validation 90% PI coverage followed the exact same pattern: **`90.56%`** overall, dropping from **`96.01%`** in Q1 to **`83.27%`** in Q4.)*

![OOD Distance Stratification](docs/figures/ood_quartile_stratification.png)
*Figure 3: MAE climbs steadily from Q1 to Q4 (`+50.6%`) while homoscedastic total predictive SD remains flat (`~8.07 °C`), causing 90% interval coverage to drop well below nominal for OOD proteins.*

---

## Ongoing Extensions

To resolve the compositional bottleneck and the Q4 under-coverage gap documented above, current follow-up work focuses on three upgrades:
1. **Homology-Aware Splits (`MMseqs2`):** Enforcing zero `cluster#` overlap across train/validation/test splits to eliminate sequence-identity leakage.
2. **Pretrained Protein Representations (`ESM-2`):** Replacing raw amino acid composition with dense sequence embeddings to improve predictive signal beyond $R^2 = 0.127$.
3. **Heteroscedastic & Conformal Calibration:** Applying Mahalanobis-normalized conformal prediction to restore nominal `90%` coverage in high-distance regimes (`Q4`).

---

## Interactive Diagnostic Dashboard

This repository includes an offline **React + TypeScript** dashboard (`src/App.tsx`) with zero external network calls:
* **Held-Out Test Summary:** KPI strip and Validation vs. Locked Test benchmark comparison.
* **Calibration & Residuals:** Interactive reliability curve across $\alpha \in [0.10, 0.95]$.
* **OOD Distance Stratification:** Q1–Q4 Mahalanobis quartile inspector with coverage-vs.-MAE charts.
* **Probabilistic Model & Audit:** Duplicate-sequence noise floor audit, Gibbs sampler diagnostics, and future extensions.

![Dashboard Preview](docs/figures/dashboard_preview.png)
*Figure 4: Local React + TypeScript diagnostic dashboard.*

### Run Locally
```bash
npm install
npm run dev
```

Open `http://localhost:5173/` in your browser. To validate bundle compliance ($\le 1\text{ MB}$ code, zero external network calls):

```bash
npm run check
```

---

## Repository Structure

```text
protein-thermostability-pai/
├── README.md
├── docs/
│   └── figures/
│       ├── title_banner_16x9.png           # 16:9 hero banner
│       ├── calibration_curve.png           # Nominal vs. empirical coverage curve
│       ├── ood_quartile_stratification.png # Q1–Q4 MAE vs. 90% PI coverage plot
│       └── dashboard_preview.png           # Screenshot of interactive React dashboard
├── notebooks/
│   └── bayesian_meltome_tm.ipynb           # Full Gibbs sampler, diagnostics & evaluation
├── results/
│   ├── final_test_metrics.json             # Summary JSON of OLS & Bayesian test metrics
│   ├── test_distance_stratification.csv    # Q1–Q4 Mahalanobis distance table
│   └── test_predictions_with_uncertainty.csv # Sequence-level predictions & PIs (N=5,422)
├── src/
│   └── App.tsx                             # Interactive React + TypeScript dashboard
└── package.json
```

---

## Sources & Acknowledgements

* **Dataset:** [Meltome Atlas (Zenodo)](https://zenodo.org/) & Jarzab et al., *Nature Methods* (2020)
* **Author:** **Rabia Waseem Baig** (BS Bioinformatics, COMSATS University Islamabad)
* **Origin:** Developed as a final project for Stanford's *Probability for AI* course (Fall 2026) and maintained as an active research benchmark on uncertainty quantification for biological sequences.
```

---

### Quick Tip for Your Images
Create a `docs/figures/` folder in your repo and drop in the 4 images matching those exact filenames (`title_banner_16x9.png`, `calibration_curve.png`, `ood_quartile_stratification.png`, and a clean screenshot of your Vite dashboard as `dashboard_preview.png`). GitHub will render the entire visual story automatically with zero broken links.
