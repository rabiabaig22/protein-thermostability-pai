
import { useState } from "react";

interface SplitBenchmark {
  split: string;
  bayesMae: number;
  olsMae: number;
  bayesRmse: number;
  olsRmse: number;
  r2: number;
  cov50: string;
  cov90: string;
  calibGap: string;
  nlpd: string;
}

interface CalibrationPoint {
  nominal: number;
  ideal: number;
  empirical: number;
}

interface MahaQuartile {
  quartile: string;
  shortLabel: string;
  n: number;
  meanMaha: number;
  mae: number;
  rmse: number;
  epistemicSd: number;
  totalSd: number;
  cov50: number;
  cov90: number;
  nominal90: number;
}

const SPLIT_BENCHMARKS: SplitBenchmark[] = [
  {
    split: "Validation (N = 5,213)",
    bayesMae: 6.0344,
    olsMae: 6.0349,
    bayesRmse: 8.3333,
    olsRmse: 8.3335,
    r2: 0.1196,
    cov50: "58.35%",
    cov90: "90.56%",
    calibGap: "0.0558",
    nlpd: "—",
  },
  {
    split: "Locked Test (N = 5,422)",
    bayesMae: 5.9332,
    olsMae: 5.9337,
    bayesRmse: 8.0981,
    olsRmse: 8.0982,
    r2: 0.1271,
    cov50: "58.24%",
    cov90: "91.18%",
    calibGap: "0.0553",
    nlpd: "3.5105 nats",
  },
];

const CALIBRATION_CURVE: CalibrationPoint[] = [
  { nominal: 10, ideal: 10, empirical: 12.1 },
  { nominal: 20, ideal: 20, empirical: 24.0 },
  { nominal: 30, ideal: 30, empirical: 35.8 },
  { nominal: 40, ideal: 40, empirical: 47.2 },
  { nominal: 50, ideal: 50, empirical: 58.24 },
  { nominal: 60, ideal: 60, empirical: 67.9 },
  { nominal: 70, ideal: 70, empirical: 76.8 },
  { nominal: 80, ideal: 80, empirical: 84.9 },
  { nominal: 90, ideal: 90, empirical: 91.18 },
  { nominal: 95, ideal: 95, empirical: 94.6 },
];

const MAHA_QUARTILES: MahaQuartile[] = [
  {
    quartile: "Q1 (Closest)",
    shortLabel: "Q1",
    n: 1356,
    meanMaha: 2.619,
    mae: 4.9195,
    rmse: 6.4158,
    epistemicSd: 0.1397,
    totalSd: 8.0665,
    cov50: 64.23,
    cov90: 95.94,
    nominal90: 90.0,
  },
  {
    quartile: "Q2",
    shortLabel: "Q2",
    n: 1355,
    meanMaha: 3.44,
    mae: 5.2224,
    rmse: 6.8846,
    epistemicSd: 0.1784,
    totalSd: 8.0672,
    cov50: 62.14,
    cov90: 94.39,
    nominal90: 90.0,
  },
  {
    quartile: "Q3",
    shortLabel: "Q3",
    n: 1355,
    meanMaha: 4.291,
    mae: 6.1801,
    rmse: 8.5173,
    epistemicSd: 0.2194,
    totalSd: 8.0683,
    cov50: 56.68,
    cov90: 90.48,
    nominal90: 90.0,
  },
  {
    quartile: "Q4 (Farthest)",
    shortLabel: "Q4",
    n: 1356,
    meanMaha: 6.252,
    mae: 7.4104,
    rmse: 10.0601,
    epistemicSd: 0.3162,
    totalSd: 8.0719,
    cov50: 49.93,
    cov90: 83.92,
    nominal90: 90.0,
  },
];

const formatSigned = (val: number, decimals = 2) => {
  const sign = val > 0 ? "+" : val < 0 ? "−" : "";
  return `${sign}${Math.abs(val).toFixed(decimals)}`;
};

export default function App() {
  const [hoveredCal, setHoveredCal] = useState<number>(50);
  const [hoveredQIdx, setHoveredQIdx] = useState<number | null>(null);

  const activeCal =
    CALIBRATION_CURVE.find((pt) => pt.nominal === hoveredCal) ?? CALIBRATION_CURVE[4];
  const calGap = activeCal.empirical - activeCal.nominal;

  // Reliability Diagram SVG geometry
  const rel = { w: 680, h: 320, left: 56, right: 28, top: 22, bottom: 48 };
  const relW = rel.w - rel.left - rel.right;
  const relH = rel.h - rel.top - rel.bottom;
  const mapRelX = (v: number) => rel.left + (v / 100) * relW;
  const mapRelY = (v: number) => rel.top + relH - (v / 100) * relH;

  // OOD Panel A (Coverage across Q1..Q4) SVG geometry
  const covSvg = { w: 460, h: 270, left: 50, right: 24, top: 22, bottom: 44 };
  const covW = covSvg.w - covSvg.left - covSvg.right;
  const covH = covSvg.h - covSvg.top - covSvg.bottom;
  const covMin = 40;
  const covMax = 100;
  const mapCovX = (idx: number) =>
    covSvg.left + ((idx + 0.5) / MAHA_QUARTILES.length) * covW;
  const mapCovY = (v: number) =>
    covSvg.top + covH - ((v - covMin) / (covMax - covMin)) * covH;

  // OOD Panel B (MAE vs Mean Mahalanobis Distance) SVG geometry
  const maeSvg = { w: 460, h: 270, left: 50, right: 24, top: 22, bottom: 44 };
  const maeW = maeSvg.w - maeSvg.left - maeSvg.right;
  const maeH = maeSvg.h - maeSvg.top - maeSvg.bottom;
  const mahaMin = 2;
  const mahaMax = 7;
  const maeMin = 4;
  const maeMax = 8.5;
  const mapMahaX = (d: number) =>
    maeSvg.left + ((d - mahaMin) / (mahaMax - mahaMin)) * maeW;
  const mapMaeY = (v: number) =>
    maeSvg.top + maeH - ((v - maeMin) / (maeMax - maeMin)) * maeH;

  return (
    <div className="tm-root">
      <style>{`
        .tm-root {
          --bg: #F8F9FA;
          --surface: #FFFFFF;
          --surface-subtle: #F3F4F6;
          --ink: #111827;
          --ink-2: #374151;
          --muted: #6B7280;
          --border: #E5E7EB;
          --border-strong: #D1D5DB;
          --accent: #0F4C81;
          --accent-soft: #EFF6FF;
          --warm: #B45309;
          --neg: #B42318;
          --neg-soft: #FEF3F2;
          --font-sans: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;

          background: var(--bg);
          color: var(--ink);
          min-height: 100vh;
          font-family: var(--font-sans);
          font-size: 15px;
          line-height: 1.58;
          -webkit-font-smoothing: antialiased;
        }

        .tm-root * {
          box-sizing: border-box;
        }

        .tm-wrap {
          max-width: 1080px;
          margin: 0 auto;
          padding: 40px 24px 72px;
        }

        .tm-eyebrow {
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          gap: 6px 16px;
          font-size: 12px;
          font-weight: 600;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          color: var(--muted);
          margin-bottom: 10px;
        }

        .tm-eyebrow-mono {
          font-family: var(--font-mono);
          font-weight: 500;
          text-transform: none;
          letter-spacing: 0;
          color: var(--ink-2);
        }

        .tm-title {
          font-size: clamp(26px, 3.4vw, 34px);
          font-weight: 700;
          letter-spacing: -0.025em;
          line-height: 1.18;
          margin: 0 0 10px;
          max-width: 820px;
        }

        .tm-subtitle {
          font-size: 16px;
          color: var(--ink-2);
          margin: 0 0 14px;
          max-width: 800px;
        }

        .tm-byline {
          font-size: 13.5px;
          color: var(--muted);
          margin: 0 0 24px;
        }

        .tm-byline strong {
          color: var(--ink);
          font-weight: 600;
        }

        .tm-kpi-strip {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 8px;
          box-shadow: 0 1px 2px rgba(16, 24, 40, 0.04);
          overflow: hidden;
          margin-bottom: 24px;
        }

        .tm-kpi-cell {
          padding: 16px 18px;
          border-right: 1px solid var(--border);
        }

        .tm-kpi-cell:last-child {
          border-right: none;
        }

        .tm-kpi-label {
          font-size: 12px;
          font-weight: 500;
          color: var(--muted);
          margin-bottom: 5px;
        }

        .tm-kpi-val {
          font-size: 21px;
          font-weight: 650;
          letter-spacing: -0.02em;
          font-variant-numeric: tabular-nums;
          line-height: 1.25;
        }

        .tm-kpi-sub {
          margin-top: 4px;
          font-size: 12.5px;
          color: var(--muted);
          font-variant-numeric: tabular-nums;
        }

        .tm-nav {
          position: sticky;
          top: 0;
          z-index: 20;
          background: rgba(248, 249, 250, 0.92);
          backdrop-filter: blur(8px);
          border-bottom: 1px solid var(--border);
          margin: 0 -24px 32px;
          padding: 0 24px;
          display: flex;
          gap: 24px;
          overflow-x: auto;
        }

        .tm-nav a {
          padding: 12px 2px;
          font-size: 13.5px;
          font-weight: 500;
          color: var(--muted);
          text-decoration: none;
          white-space: nowrap;
          border-bottom: 2px solid transparent;
          transition: color 0.15s ease, border-color 0.15s ease;
        }

        .tm-nav a:hover {
          color: var(--ink);
          border-bottom-color: var(--border-strong);
        }

        .tm-nav a:focus-visible {
          outline: 2px solid var(--accent);
          outline-offset: 2px;
        }

        .tm-section {
          margin-bottom: 38px;
          scroll-margin-top: 60px;
        }

        .tm-section-title {
          font-size: 19px;
          font-weight: 650;
          letter-spacing: -0.015em;
          margin: 0 0 6px;
        }

        .tm-section-lead {
          margin: 0 0 16px;
          color: var(--ink-2);
          font-size: 14.5px;
          max-width: 820px;
        }

        .tm-card {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 8px;
          padding: 20px 24px;
          box-shadow: 0 1px 2px rgba(16, 24, 40, 0.04);
        }

        .tm-grid-2 {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 18px;
        }

        .tm-subhead {
          font-size: 14.5px;
          font-weight: 600;
          margin: 0 0 4px;
        }

        .tm-caption {
          font-size: 12.5px;
          color: var(--muted);
          margin: 0 0 14px;
        }

        .tm-table-wrap {
          overflow-x: auto;
        }

        .tm-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 13.5px;
          font-variant-numeric: tabular-nums;
        }

        .tm-table th {
          text-align: left;
          font-size: 11.5px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: var(--muted);
          padding: 9px 10px;
          border-bottom: 1px solid var(--border-strong);
          white-space: nowrap;
        }

        .tm-table th.num,
        .tm-table td.num {
          text-align: right;
        }

        .tm-table td {
          padding: 10px;
          border-bottom: 1px solid var(--border);
          color: var(--ink-2);
          white-space: nowrap;
        }

        .tm-table tbody tr:last-child td {
          border-bottom: none;
        }

        .tm-table tbody tr:hover {
          background: var(--surface-subtle);
        }

        .tm-table tbody tr.is-active {
          background: var(--accent-soft);
        }

        .tm-mono {
          font-family: var(--font-mono);
          font-size: 13px;
        }

        .tm-pill {
          display: inline-block;
          padding: 2px 8px;
          border-radius: 999px;
          font-size: 12px;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
        }

        .tm-pill-ok {
          background: var(--accent-soft);
          color: var(--accent);
        }

        .tm-pill-neg {
          background: var(--neg-soft);
          color: var(--neg);
        }

        .tm-callout {
          background: var(--surface-subtle);
          border-left: 3px solid var(--accent);
          border-radius: 0 6px 6px 0;
          padding: 12px 16px;
          margin-bottom: 18px;
          font-size: 14px;
          color: var(--ink-2);
        }

        .tm-readout {
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          align-items: center;
          gap: 8px 16px;
          padding: 10px 14px;
          background: var(--surface-subtle);
          border: 1px solid var(--border);
          border-radius: 6px;
          font-size: 13px;
          margin-bottom: 14px;
          font-variant-numeric: tabular-nums;
        }

        .tm-list {
          margin: 8px 0 0;
          padding-left: 18px;
          font-size: 14px;
          color: var(--ink-2);
          line-height: 1.65;
        }

        .tm-list li + li {
          margin-top: 8px;
        }

        .tm-code {
          font-family: var(--font-mono);
          font-size: 12.5px;
          background: var(--surface-subtle);
          padding: 1px 5px;
          border-radius: 4px;
          color: var(--ink);
        }

        .tm-footer {
          border-top: 1px solid var(--border);
          padding-top: 18px;
          margin-top: 40px;
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          gap: 8px 16px;
          font-size: 13px;
          color: var(--muted);
        }

        @media (max-width: 860px) {
          .tm-kpi-strip {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .tm-kpi-cell:nth-child(2) {
            border-right: none;
          }
          .tm-kpi-cell:nth-child(1),
          .tm-kpi-cell:nth-child(2) {
            border-bottom: 1px solid var(--border);
          }
          .tm-grid-2 {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 520px) {
          .tm-wrap {
            padding: 24px 16px 48px;
          }
          .tm-kpi-strip {
            grid-template-columns: 1fr;
          }
          .tm-kpi-cell {
            border-right: none;
            border-bottom: 1px solid var(--border);
          }
          .tm-kpi-cell:last-child {
            border-bottom: none;
          }
        }
      `}</style>

      <div className="tm-wrap">
        <header>
          <div className="tm-eyebrow">
            <span>Stanford Probability for AI · Fall 2026</span>
            <span className="tm-eyebrow-mono">Meltome Atlas (N = 36,855)</span>
          </div>

          <h1 className="tm-title">
            Predicting Protein Melting Temperature (T<sub>m</sub>) Under Uncertainty
          </h1>

          <p className="tm-subtitle">
            Conjugate Normal–Inverse-Gamma Bayesian Linear Regression vs. OLS: Calibration,
            Variance Decomposition, and Out-of-Distribution Behavior
          </p>

          <p className="tm-byline">
            By <strong>Rabia Waseem Baig</strong> · Jarzab et al., <em>Nature Methods</em> (2020)
          </p>
        </header>

        <section className="tm-kpi-strip" aria-label="Locked test highlights">
          <div className="tm-kpi-cell">
            <div className="tm-kpi-label">Locked Test MAE (N = 5,422)</div>
            <div className="tm-kpi-val">5.9332 °C</div>
            <div className="tm-kpi-sub">OLS: 5.9337 °C · R² = 0.1271</div>
          </div>

          <div className="tm-kpi-cell">
            <div className="tm-kpi-label">90% Interval Coverage</div>
            <div className="tm-kpi-val">91.18%</div>
            <div className="tm-kpi-sub">Mean width: 26.52 °C · Gap: 0.0553</div>
          </div>

          <div className="tm-kpi-cell">
            <div className="tm-kpi-label">Aleatoric vs. Epistemic SD</div>
            <div className="tm-kpi-val">8.07 vs. 0.21 °C</div>
            <div className="tm-kpi-sub">Assay noise &gt;99.9% of variance</div>
          </div>

          <div className="tm-kpi-cell">
            <div className="tm-kpi-label">OOD Coverage Drop (Q1 → Q4)</div>
            <div className="tm-kpi-val">95.94% → 83.92%</div>
            <div className="tm-kpi-sub">Epistemic SD vs. dₘ: r = 0.9991</div>
          </div>
        </section>

        <nav className="tm-nav" aria-label="Report sections">
          <a href="#summary">1. Held-Out Test Summary</a>
          <a href="#calibration">2. Calibration &amp; Residuals</a>
          <a href="#ood">3. OOD Distance Stratification</a>
          <a href="#methodology">4. Probabilistic Model &amp; Audit</a>
        </nav>

        {/* SECTION 1: HELD-OUT SUMMARY */}
        <section id="summary" className="tm-section">
          <h2 className="tm-section-title">1. Held-Out Test Summary</h2>
          <p className="tm-section-lead">
            Evaluating whether primary amino acid composition predicts cellular melting
            temperatures within ~5 °C and whether conjugate posterior intervals expand reliably
            for compositionally distant proteins.
          </p>

          <div className="tm-callout">
            <strong>Core Finding — Marginal calibration masks OOD under-coverage:</strong> On the
            locked Meltome Atlas test set (<strong>N = 5,422</strong>), conjugate Bayesian linear
            regression matches frequentist OLS point accuracy (<strong>5.9332 °C MAE</strong>)
            and achieves well-calibrated marginal 90% intervals (<strong>91.18% coverage</strong>,{" "}
            <strong>3.5105 nats NLPD</strong>). However, while epistemic uncertainty scales
            linearly with Mahalanobis distance (<em>r</em> = 0.9991), homoscedastic observation
            noise (8.0653 °C) keeps total interval width nearly fixed—causing 90% coverage to drop
            from <strong>95.94%</strong> in-distribution (Q1) to <strong>83.92%</strong>{" "}
            out-of-distribution (Q4).
          </div>

          <div className="tm-card">
            <h3 className="tm-subhead">Validation vs. Locked Held-Out Test Benchmarks</h3>
            <p className="tm-caption">
              Bayesian posterior predictive mean matches OLS point performance across both splits.
            </p>

            <div className="tm-table-wrap">
              <table className="tm-table">
                <thead>
                  <tr>
                    <th>Dataset Split</th>
                    <th className="num">Bayes MAE</th>
                    <th className="num">OLS MAE</th>
                    <th className="num">Bayes RMSE</th>
                    <th className="num">OLS RMSE</th>
                    <th className="num">R²</th>
                    <th className="num">50% Cov.</th>
                    <th className="num">90% Cov.</th>
                    <th className="num">Calib. Gap</th>
                    <th className="num">Mean NLPD</th>
                  </tr>
                </thead>
                <tbody>
                  {SPLIT_BENCHMARKS.map((row) => (
                    <tr key={row.split}>
                      <td style={{ fontWeight: 600, color: "var(--ink)" }}>{row.split}</td>
                      <td className="num tm-mono">{row.bayesMae.toFixed(4)} °C</td>
                      <td className="num tm-mono">{row.olsMae.toFixed(4)} °C</td>
                      <td className="num tm-mono">{row.bayesRmse.toFixed(4)} °C</td>
                      <td className="num tm-mono">{row.olsRmse.toFixed(4)} °C</td>
                      <td className="num tm-mono">{row.r2.toFixed(4)}</td>
                      <td className="num tm-mono">{row.cov50}</td>
                      <td className="num">
                        <span className="tm-pill tm-pill-ok">{row.cov90}</span>
                      </td>
                      <td className="num tm-mono">{row.calibGap}</td>
                      <td className="num tm-mono">{row.nlpd}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* SECTION 2: CALIBRATION */}
        <section id="calibration" className="tm-section">
          <h2 className="tm-section-title">2. Posterior Predictive Calibration &amp; Residuals</h2>
          <p className="tm-section-lead">
            Across nominal prediction interval levels α ∈ [0.10, 0.95] on the locked test set (N =
            5,422), the mean calibration gap is <strong>0.0553</strong>. Inner intervals (e.g.,
            50% nominal → <strong>58.24%</strong> empirical) over-cover because biological T
            <sub>m</sub> residuals are leptokurtic—more peaked near the mean with heavier tails
            than a Gaussian likelihood.
          </p>

          <div className="tm-card">
            <div className="tm-readout">
              <span>
                Selected level: <strong>{activeCal.nominal}% nominal</strong> →{" "}
                <strong>{activeCal.empirical.toFixed(2)}% empirical</strong>
              </span>
              <span className="tm-mono">
                Residual from y = x: {formatSigned(calGap, 2)} pp
              </span>
            </div>

            <svg
              viewBox={`0 0 ${rel.w} ${rel.h}`}
              style={{ width: "100%", height: "auto", display: "block" }}
              role="img"
              aria-label="Reliability diagram comparing nominal prediction intervals against empirical coverage"
            >
              {[0, 20, 40, 60, 80, 100].map((t) => (
                <g key={t}>
                  <line
                    x1={rel.left}
                    x2={rel.w - rel.right}
                    y1={mapRelY(t)}
                    y2={mapRelY(t)}
                    stroke="#E5E7EB"
                    strokeWidth="1"
                  />
                  <line
                    x1={mapRelX(t)}
                    x2={mapRelX(t)}
                    y1={rel.top}
                    y2={rel.h - rel.bottom}
                    stroke="#F3F4F6"
                    strokeWidth="1"
                  />
                  <text
                    x={rel.left - 8}
                    y={mapRelY(t)}
                    textAnchor="end"
                    dominantBaseline="middle"
                    fontSize="11"
                    fill="#6B7280"
                  >
                    {t}%
                  </text>
                  <text
                    x={mapRelX(t)}
                    y={rel.h - rel.bottom + 17}
                    textAnchor="middle"
                    fontSize="11"
                    fill="#6B7280"
                  >
                    {t}%
                  </text>
                </g>
              ))}

              {/* Ideal y = x diagonal */}
              <line
                x1={mapRelX(0)}
                y1={mapRelY(0)}
                x2={mapRelX(100)}
                y2={mapRelY(100)}
                stroke="#9CA3AF"
                strokeWidth="1.5"
                strokeDasharray="5 5"
              />
              <text
                x={mapRelX(24)}
                y={mapRelY(19)}
                fontSize="11"
                fill="#6B7280"
                transform={`rotate(-22, ${mapRelX(24)}, ${mapRelY(19)})`}
              >
                Ideal calibration (y = x)
              </text>

              {/* Empirical curve */}
              <polyline
                fill="none"
                stroke="#0F4C81"
                strokeWidth="2.2"
                points={CALIBRATION_CURVE.map(
                  (pt) => `${mapRelX(pt.nominal)},${mapRelY(pt.empirical)}`,
                ).join(" ")}
              />

              {/* Stems & points */}
              {CALIBRATION_CURVE.map((pt) => {
                const cx = mapRelX(pt.nominal);
                const cy = mapRelY(pt.empirical);
                const diagY = mapRelY(pt.nominal);
                const isSelected = hoveredCal === pt.nominal;
                const isUnder = pt.empirical < pt.nominal;
                const showStaticLabel =
                  pt.nominal === 50 || pt.nominal === 90 || pt.nominal === 95;

                return (
                  <g
                    key={pt.nominal}
                    style={{ cursor: "pointer" }}
                    onMouseEnter={() => setHoveredCal(pt.nominal)}
                    onClick={() => setHoveredCal(pt.nominal)}
                  >
                    <line
                      x1={cx}
                      x2={cx}
                      y1={diagY}
                      y2={cy}
                      stroke={isUnder ? "#B42318" : "#0F4C81"}
                      strokeWidth={isSelected ? "2.4" : "1.2"}
                      strokeOpacity={isSelected ? "0.8" : "0.4"}
                    />
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isSelected ? 6 : 4}
                      fill={isUnder ? "#B42318" : "#0F4C81"}
                      stroke="#FFFFFF"
                      strokeWidth="1.5"
                    />
                    {(isSelected || showStaticLabel) && (
                      <text
                        x={cx}
                        y={pt.nominal === 95 ? cy + 16 : cy - 11}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight={isSelected ? "700" : "500"}
                        fill="#111827"
                      >
                        {pt.empirical.toFixed(1)}%
                      </text>
                    )}
                  </g>
                );
              })}

              <text
                x={rel.left + relW / 2}
                y={rel.h - 8}
                textAnchor="middle"
                fontSize="12"
                fill="#4B5563"
              >
                Nominal Prediction Interval Level (%)
              </text>
            </svg>
          </div>
        </section>

        {/* SECTION 3: OOD STRATIFICATION */}
        <section id="ood" className="tm-section">
          <h2 className="tm-section-title">
            3. Out-of-Distribution Stratification by Mahalanobis Distance
          </h2>
          <p className="tm-section-lead">
            Partitioning locked test sequences by feature-space Mahalanobis distance (d<sub>M</sub>)
            shows that while epistemic SD grows 2.26× from Q1 (0.1397 °C) to Q4 (0.3162 °C),
            homoscedastic assay noise (8.0653 °C) dominates total SD—causing 90% coverage to drop by
            12.02 percentage points as test MAE rises by 50.6%.
          </p>

          <div className="tm-grid-2" style={{ marginBottom: "18px" }}>
            {/* Panel A: Coverage */}
            <div className="tm-card">
              <h3 className="tm-subhead">Empirical Coverage vs. Nominal Targets</h3>
              <p className="tm-caption">
                90% (top) and 50% (bottom) coverage across Q1–Q4 relative to dashed nominal lines.
              </p>

              <svg
                viewBox={`0 0 ${covSvg.w} ${covSvg.h}`}
                style={{ width: "100%", height: "auto", display: "block" }}
                role="img"
                aria-label="90 percent and 50 percent prediction interval coverage across distance quartiles"
              >
                {[40, 50, 60, 70, 80, 90, 100].map((t) => {
                  const isTarget = t === 90 || t === 50;
                  return (
                    <g key={t}>
                      <line
                        x1={covSvg.left}
                        x2={covSvg.w - covSvg.right}
                        y1={mapCovY(t)}
                        y2={mapCovY(t)}
                        stroke={isTarget ? "#9CA3AF" : "#E5E7EB"}
                        strokeWidth={isTarget ? "1.4" : "1"}
                        strokeDasharray={isTarget ? "4 4" : undefined}
                      />
                      <text
                        x={covSvg.left - 8}
                        y={mapCovY(t)}
                        textAnchor="end"
                        dominantBaseline="middle"
                        fontSize="11"
                        fontWeight={isTarget ? "600" : "400"}
                        fill={isTarget ? "#111827" : "#6B7280"}
                      >
                        {t}%
                      </text>
                    </g>
                  );
                })}

                {/* 90% and 50% curves */}
                <polyline
                  fill="none"
                  stroke="#0F4C81"
                  strokeWidth="2.2"
                  points={MAHA_QUARTILES.map((q, i) => `${mapCovX(i)},${mapCovY(q.cov90)}`).join(
                    " ",
                  )}
                />
                <polyline
                  fill="none"
                  stroke="#6B7280"
                  strokeWidth="1.8"
                  strokeDasharray="3 2"
                  points={MAHA_QUARTILES.map((q, i) => `${mapCovX(i)},${mapCovY(q.cov50)}`).join(
                    " ",
                  )}
                />

                {MAHA_QUARTILES.map((q, i) => {
                  const cx = mapCovX(i);
                  const cy90 = mapCovY(q.cov90);
                  const cy50 = mapCovY(q.cov50);
                  const under90 = q.cov90 < 90;
                  const under50 = q.cov50 < 50;
                  const active = hoveredQIdx === i;

                  return (
                    <g
                      key={q.quartile}
                      style={{ cursor: "pointer" }}
                      onMouseEnter={() => setHoveredQIdx(i)}
                      onMouseLeave={() => setHoveredQIdx(null)}
                    >
                      <circle
                        cx={cx}
                        cy={cy90}
                        r={active ? 6.5 : 4.5}
                        fill={under90 ? "#B42318" : "#0F4C81"}
                        stroke="#FFFFFF"
                        strokeWidth="1.5"
                      />
                      <text
                        x={cx}
                        y={cy90 - 10}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="600"
                        fill={under90 ? "#B42318" : "#0F4C81"}
                      >
                        {q.cov90.toFixed(1)}%
                      </text>

                      <circle
                        cx={cx}
                        cy={cy50}
                        r={active ? 5.5 : 3.8}
                        fill={under50 ? "#B42318" : "#4B5563"}
                        stroke="#FFFFFF"
                        strokeWidth="1.2"
                      />
                      <text
                        x={cx}
                        y={cy50 + 15}
                        textAnchor="middle"
                        fontSize="10.5"
                        fill={under50 ? "#B42318" : "#4B5563"}
                      >
                        {q.cov50.toFixed(1)}%
                      </text>

                      <text
                        x={cx}
                        y={covSvg.h - covSvg.bottom + 18}
                        textAnchor="middle"
                        fontSize="11.5"
                        fontWeight={active ? "700" : "500"}
                        fill="#374151"
                      >
                        {q.shortLabel}
                      </text>
                    </g>
                  );
                })}

                <text
                  x={covSvg.left + covW / 2}
                  y={covSvg.h - 6}
                  textAnchor="middle"
                  fontSize="11.5"
                  fill="#4B5563"
                >
                  Mahalanobis Distance Quartile
                </text>
              </svg>
            </div>

            {/* Panel B: MAE vs Distance */}
            <div className="tm-card">
              <h3 className="tm-subhead">Test MAE vs. Mean Mahalanobis Distance</h3>
              <p className="tm-caption">
                Plotted on true d<sub>M</sub> coordinates; annotations show epistemic SD (σ
                <sub>epi</sub>).
              </p>

              <svg
                viewBox={`0 0 ${maeSvg.w} ${maeSvg.h}`}
                style={{ width: "100%", height: "auto", display: "block" }}
                role="img"
                aria-label="Test MAE plotted against mean Mahalanobis distance across quartiles"
              >
                {[4, 5, 6, 7, 8].map((t) => (
                  <g key={t}>
                    <line
                      x1={maeSvg.left}
                      x2={maeSvg.w - maeSvg.right}
                      y1={mapMaeY(t)}
                      y2={mapMaeY(t)}
                      stroke="#E5E7EB"
                      strokeWidth="1"
                    />
                    <text
                      x={maeSvg.left - 8}
                      y={mapMaeY(t)}
                      textAnchor="end"
                      dominantBaseline="middle"
                      fontSize="11"
                      fill="#6B7280"
                    >
                      {t}°C
                    </text>
                  </g>
                ))}

                {[2, 3, 4, 5, 6, 7].map((d) => (
                  <text
                    key={d}
                    x={mapMahaX(d)}
                    y={maeSvg.h - maeSvg.bottom + 18}
                    textAnchor="middle"
                    fontSize="11"
                    fill="#6B7280"
                  >
                    {d}
                  </text>
                ))}

                <polyline
                  fill="none"
                  stroke="#B45309"
                  strokeWidth="2.2"
                  points={MAHA_QUARTILES.map(
                    (q) => `${mapMahaX(q.meanMaha)},${mapMaeY(q.mae)}`,
                  ).join(" ")}
                />

                {MAHA_QUARTILES.map((q, i) => {
                  const cx = mapMahaX(q.meanMaha);
                  const cy = mapMaeY(q.mae);
                  const active = hoveredQIdx === i;

                  return (
                    <g
                      key={q.quartile}
                      style={{ cursor: "pointer" }}
                      onMouseEnter={() => setHoveredQIdx(i)}
                      onMouseLeave={() => setHoveredQIdx(null)}
                    >
                      <circle
                        cx={cx}
                        cy={cy}
                        r={active ? 6.5 : 4.8}
                        fill="#B45309"
                        stroke="#FFFFFF"
                        strokeWidth="1.5"
                      />
                      <text
                        x={cx}
                        y={cy - 11}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="600"
                        fill="#111827"
                      >
                        {q.shortLabel}: {q.mae.toFixed(2)}°
                      </text>
                      <text
                        x={cx}
                        y={cy + 16}
                        textAnchor="middle"
                        fontSize="10"
                        fill="#6B7280"
                      >
                        σ_epi {q.epistemicSd.toFixed(2)}°
                      </text>
                    </g>
                  );
                })}

                <text
                  x={maeSvg.left + maeW / 2}
                  y={maeSvg.h - 6}
                  textAnchor="middle"
                  fontSize="11.5"
                  fill="#4B5563"
                >
                  Mean Mahalanobis Distance (dₘ)
                </text>
              </svg>
            </div>
          </div>

          <div className="tm-card">
            <h3 className="tm-subhead">Distance-Stratified Locked Test Breakdown (N = 5,422)</h3>
            <p className="tm-caption">
              Hover any row to highlight its position in both plots above.
            </p>

            <div className="tm-table-wrap">
              <table className="tm-table">
                <thead>
                  <tr>
                    <th>Quartile</th>
                    <th className="num">N</th>
                    <th className="num">Mean dₘ</th>
                    <th className="num">MAE (°C)</th>
                    <th className="num">RMSE (°C)</th>
                    <th className="num">Epistemic SD</th>
                    <th className="num">Total SD</th>
                    <th className="num">50% Cov.</th>
                    <th className="num">90% Cov.</th>
                  </tr>
                </thead>
                <tbody>
                  {MAHA_QUARTILES.map((row, idx) => (
                    <tr
                      key={row.quartile}
                      className={hoveredQIdx === idx ? "is-active" : undefined}
                      onMouseEnter={() => setHoveredQIdx(idx)}
                      onMouseLeave={() => setHoveredQIdx(null)}
                    >
                      <td style={{ fontWeight: 600, color: "var(--ink)" }}>{row.quartile}</td>
                      <td className="num tm-mono">{row.n.toLocaleString()}</td>
                      <td className="num tm-mono">{row.meanMaha.toFixed(3)}</td>
                      <td className="num tm-mono">{row.mae.toFixed(4)}</td>
                      <td className="num tm-mono">{row.rmse.toFixed(4)}</td>
                      <td className="num tm-mono">{row.epistemicSd.toFixed(4)} °C</td>
                      <td className="num tm-mono">{row.totalSd.toFixed(4)} °C</td>
                      <td className="num tm-mono">{row.cov50.toFixed(2)}%</td>
                      <td className="num">
                        <span
                          className={`tm-pill ${
                            row.cov90 < 90 ? "tm-pill-neg" : "tm-pill-ok"
                          }`}
                        >
                          {row.cov90.toFixed(2)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* SECTION 4: METHODOLOGY */}
        <section id="methodology" className="tm-section">
          <h2 className="tm-section-title">4. Probabilistic Model &amp; Data Audit</h2>

          <div className="tm-grid-2">
            <div className="tm-card">
              <h3 className="tm-subhead">Dataset &amp; Irreducible Experimental Noise</h3>
              <ul className="tm-list">
                <li>
                  <strong>Splits:</strong> Meltome Atlas cellular thermal proteome profiling data
                  partitioned into Training (<em>N</em> = 26,220), Validation (<em>N</em> = 5,213),
                  and Locked Test (<em>N</em> = 5,422).
                </li>
                <li>
                  <strong>Duplicate Sequence Noise Floor:</strong> Auditing 471 identical amino
                  acid sequence groups (970 rows) in the training split reveals a{" "}
                  <strong>2.87 °C median within-sequence T<sub>m</sub> range</strong> (2.51 °C mean
                  SD) from assay and cellular context variation alone.
                </li>
                <li>
                  <strong>Design Matrix (Φ ∈ ℝ<sup>N×20</sup>):</strong> Intercept plus 19
                  standardized canonical amino acid proportions (omitting Leucine{" "}
                  <span className="tm-code">L</span> as the simplex reference; condition number κ =
                  5.79). All scalers and Mahalanobis covariance statistics are fit strictly on
                  training data.
                </li>
              </ul>
            </div>

            <div className="tm-card">
              <h3 className="tm-subhead">Conjugate Normal–Inverse-Gamma Gibbs Sampler</h3>
              <ul className="tm-list">
                <li>
                  <strong>Generative Model:</strong>{" "}
                  <span className="tm-code">yᵢ | φᵢ, β, σ² ~ Normal(φᵢᵀβ, σ²)</span>, with priors{" "}
                  <span className="tm-code">β ~ Normal(μ₀, 2.5² I)</span> and{" "}
                  <span className="tm-code">σ² ~ Inv-Gamma(1, 1)</span>.
                </li>
                <li>
                  <strong>Posterior Sampling:</strong> 7,000 Gibbs iterations (1,000 burn-in,
                  thinning by 2) yielding <em>S</em> = 3,000 stationary draws (lag-1
                  autocorrelation of σ is −0.0054; posterior mean σ = 8.0652 °C, 95% CI: [7.9949,
                  8.1327]).
                </li>
                <li>
                  <strong>Future Extension:</strong> Replacing constant σ² with input-dependent
                  heteroscedastic noise <span className="tm-code">log σ(x) = φᵀγ</span> and
                  protein language model embeddings (ESM-2) to widen intervals dynamically for OOD
                  sequences.
                </li>
              </ul>
            </div>
          </div>
        </section>

        <footer className="tm-footer">
          <span>
            Meltome Atlas (Jarzab et al., <em>Nature Methods</em> 2020) · Stanford Probability for
            AI (Fall 2026)
          </span>
          <span className="tm-mono">Locked Test N = 5,422 · S = 3,000 Gibbs draws</span>
        </footer>
      </div>
    </div>
  );
}