import { useMemo, useState } from 'react';
import meltomeData from './meltome_results.json';

type CalibrationRow = {
  nominal_pct: number;
  observed_pct: number;
  signed_gap_pp: number;
  avg_width_c: number;
};

type DistanceCoverageRow = {
  quartile: string;
  coverage90: number;
};

type Coefficient = {
  feature: string;
  post_mean: number;
};

type Quartile = {
  quartile: string;
  mean_pred_sd: number;
  mean_epistemic_sd: number;
  mean_mahal_dist: number;
  mae: number;
};

type Results = {
  coefficients: Coefficient[];
  quartiles: Quartile[];
  metrics: {
    bayes_mae: number;
    ols_mae: number;
    bayes_rmse: number;
    ols_rmse: number;
    bayes_score_log10: number;
    ols_score_log10: number;
  };
  dataset: {
    locked_test_n: number;
    train_n: number;
    val_n: number;
    url: string;
  };
  initial_belief_pct: number;
};

const data = meltomeData as Results;

const COLORS = {
  paper: '#F7F6F2',
  panel: '#FFFFFF',
  ink: '#202A25',
  muted: '#69736C',
  line: '#DCDDD5',
  green: '#1E3A2F',
  greenLight: '#E7EEE8',
  amber: '#B45309',
  amberLight: '#F6EBDD',
  red: '#A33D32',
  grey: '#929990',
};

const calibration: CalibrationRow[] = [
  {
    nominal_pct: 50,
    observed_pct: 57.0689,
    signed_gap_pp: 7.0689,
    avg_width_c: 10.8728,
  },
  {
    nominal_pct: 80,
    observed_pct: 82.5436,
    signed_gap_pp: 2.5436,
    avg_width_c: 20.6495,
  },
  {
    nominal_pct: 90,
    observed_pct: 90.1976,
    signed_gap_pp: 0.1976,
    avg_width_c: 26.503,
  },
  {
    nominal_pct: 95,
    observed_pct: 93.8999,
    signed_gap_pp: -1.1001,
    avg_width_c: 31.5682,
  },
];

const distanceCoverage: DistanceCoverageRow[] = [
  { quartile: 'Q1 · Closest', coverage90: 96.626 },
  { quartile: 'Q2', coverage90: 92.632 },
  { quartile: 'Q3', coverage90: 87.874 },
  { quartile: 'Q4 · Farthest', coverage90: 83.653 },
];

const meanCalibrationGap = 2.7276;
const coverage50 = 57.0689;
const coverage80 = 82.5436;
const coverage90 = 90.1976;
const coverage95 = 93.8999;

const sigmaMean = 8.0627;
const sigmaLow = 7.9954;
const sigmaHigh = 8.1329;

const mahalanobisEpistemicCorrelation = 0.9992;
const meanEpistemicSd = 0.2209;
const meanPredictiveSd = 8.0626;

function fmt(value: number, digits = 2) {
  return Number(value).toFixed(digits);
}

function signed(value: number, digits = 2) {
  return `${value >= 0 ? '+' : ''}${value.toFixed(digits)}`;
}

function SectionHeading({
  number,
  title,
  subtitle,
}: {
  number: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="section-heading">
      <div className="section-number">{number}</div>
      <div>
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
    </div>
  );
}

function Metric({
  label,
  value,
  unit,
  note,
}: {
  label: string;
  value: string;
  unit?: string;
  note?: string;
}) {
  return (
    <div className="metric">
      <div className="metric-label">{label}</div>
      <div className="metric-value">
        {value}
        {unit && <span className="metric-unit">{unit}</span>}
      </div>
      {note && <div className="metric-note">{note}</div>}
    </div>
  );
}

function CalibrationPlot({
  selected,
  onSelect,
}: {
  selected: number;
  onSelect: (value: number) => void;
}) {
  const width = 520;
  const height = 300;
  const left = 52;
  const right = 20;
  const top = 20;
  const bottom = 42;

  const x = (value: number) =>
    left + (value / 100) * (width - left - right);

  const y = (value: number) =>
    height - bottom - (value / 100) * (height - top - bottom);

  return (
    <div className="plot-wrap">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Predictive interval calibration plot"
      >
        {[0, 20, 40, 60, 80, 100].map((tick) => (
          <g key={tick}>
            <line
              x1={left}
              x2={width - right}
              y1={y(tick)}
              y2={y(tick)}
              stroke={COLORS.line}
              strokeDasharray="3 4"
            />
            <text
              x={left - 10}
              y={y(tick) + 4}
              textAnchor="end"
              fontSize="10"
              fill={COLORS.muted}
            >
              {tick}
            </text>
            <text
              x={x(tick)}
              y={height - 16}
              textAnchor="middle"
              fontSize="10"
              fill={COLORS.muted}
            >
              {tick}
            </text>
          </g>
        ))}

        <line
          x1={x(0)}
          y1={y(0)}
          x2={x(100)}
          y2={y(100)}
          stroke={COLORS.grey}
          strokeWidth="1.5"
          strokeDasharray="5 5"
        />

        <text
          x={width / 2}
          y={height - 1}
          textAnchor="middle"
          fontSize="11"
          fill={COLORS.muted}
        >
          Nominal coverage (%)
        </text>

        <text
          transform={`translate(13 ${height / 2}) rotate(-90)`}
          textAnchor="middle"
          fontSize="11"
          fill={COLORS.muted}
        >
          Observed coverage (%)
        </text>

        {calibration.map((row) => {
          const active = selected === row.nominal_pct;

          return (
            <g
              key={row.nominal_pct}
              onClick={() => onSelect(row.nominal_pct)}
              style={{ cursor: 'pointer' }}
            >
              <line
                x1={x(row.nominal_pct)}
                y1={y(row.nominal_pct)}
                x2={x(row.nominal_pct)}
                y2={y(row.observed_pct)}
                stroke={active ? COLORS.amber : COLORS.green}
                strokeWidth={active ? 3 : 2}
              />
              <circle
                cx={x(row.nominal_pct)}
                cy={y(row.observed_pct)}
                r={active ? 7 : 5}
                fill={active ? COLORS.amber : COLORS.green}
                stroke="white"
                strokeWidth="2"
              />
            </g>
          );
        })}
      </svg>
      <div className="plot-hint">Select a point to inspect its interval statistics.</div>
    </div>
  );
}

function DistancePlot() {
  const width = 520;
  const height = 260;
  const left = 65;
  const right = 24;
  const top = 18;
  const bottom = 42;

  const y = (value: number) =>
    height - bottom - (value / 100) * (height - top - bottom);

  const x = (index: number) =>
    left +
    (index / (distanceCoverage.length - 1)) * (width - left - right);

  return (
    <div className="plot-wrap">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="90 percent predictive coverage by Mahalanobis distance quartile"
      >
        {[60, 70, 80, 90, 100].map((tick) => (
          <g key={tick}>
            <line
              x1={left}
              x2={width - right}
              y1={y(tick)}
              y2={y(tick)}
              stroke={COLORS.line}
              strokeDasharray="3 4"
            />
            <text
              x={left - 10}
              y={y(tick) + 4}
              textAnchor="end"
              fontSize="10"
              fill={COLORS.muted}
            >
              {tick}
            </text>
          </g>
        ))}

        <line
          x1={left}
          x2={width - right}
          y1={y(90)}
          y2={y(90)}
          stroke={COLORS.amber}
          strokeDasharray="5 4"
          strokeWidth="1.5"
        />

        <polyline
          points={distanceCoverage
            .map((row, index) => `${x(index)},${y(row.coverage90)}`)
            .join(' ')}
          fill="none"
          stroke={COLORS.green}
          strokeWidth="2.5"
        />

        {distanceCoverage.map((row, index) => (
          <g key={row.quartile}>
            <circle
              cx={x(index)}
              cy={y(row.coverage90)}
              r="5"
              fill={index === 3 ? COLORS.amber : COLORS.green}
              stroke="white"
              strokeWidth="2"
            />
            <text
              x={x(index)}
              y={y(row.coverage90) - 12}
              textAnchor="middle"
              fontSize="11"
              fontWeight="600"
              fill={COLORS.ink}
            >
              {fmt(row.coverage90, 1)}%
            </text>
            <text
              x={x(index)}
              y={height - 17}
              textAnchor="middle"
              fontSize="10"
              fill={COLORS.muted}
            >
              {row.quartile.split(' · ')[0]}
            </text>
          </g>
        ))}

        <text
          x={width / 2}
          y={height - 1}
          textAnchor="middle"
          fontSize="11"
          fill={COLORS.muted}
        >
          Mahalanobis distance quartile
        </text>
      </svg>
      <div className="plot-hint">
        Dashed line indicates nominal 90% coverage.
      </div>
    </div>
  );
}

function CoefficientPlot({
  coefficients,
}: {
  coefficients: Coefficient[];
}) {
  const [mode, setMode] = useState<'magnitude' | 'positive' | 'negative'>(
    'magnitude'
  );

  const displayed = useMemo(() => {
    let result = [...coefficients];

    if (mode === 'positive') {
      result = result.filter((item) => item.post_mean > 0);
    } else if (mode === 'negative') {
      result = result.filter((item) => item.post_mean < 0);
    }

    result.sort((a, b) => {
      if (mode === 'positive') return b.post_mean - a.post_mean;
      if (mode === 'negative') return a.post_mean - b.post_mean;
      return Math.abs(b.post_mean) - Math.abs(a.post_mean);
    });

    return result.slice(0, 20);
  }, [coefficients, mode]);

  const maxAbs =
    Math.max(...displayed.map((item) => Math.abs(item.post_mean)), 0.01);

  return (
    <div>
      <div className="control-row">
        <span className="control-label">Display</span>
        <div className="segmented">
          <button
            className={mode === 'magnitude' ? 'active' : ''}
            onClick={() => setMode('magnitude')}
          >
            Largest effects
          </button>
          <button
            className={mode === 'positive' ? 'active' : ''}
            onClick={() => setMode('positive')}
          >
            Positive
          </button>
          <button
            className={mode === 'negative' ? 'active' : ''}
            onClick={() => setMode('negative')}
          >
            Negative
          </button>
        </div>
      </div>

      <div className="coefficient-list">
        {displayed.map((item) => {
          const positive = item.post_mean >= 0;

          return (
            <div className="coefficient-row" key={item.feature}>
              <div className="coefficient-name">{item.feature}</div>
              <div className="coefficient-track">
                <div className="coefficient-zero" />
                <div
                  className={`coefficient-bar ${positive ? 'positive' : 'negative'}`}
                  style={{
                    width: `${(Math.abs(item.post_mean) / maxAbs) * 46}%`,
                    left: positive ? '50%' : undefined,
                    right: positive ? undefined : '50%',
                  }}
                />
              </div>
              <div className="coefficient-value">
                {signed(item.post_mean, 3)}
              </div>
            </div>
          );
        })}
      </div>
      <p className="small-note">
        Posterior means of standardized regression coefficients. These are
        associations conditional on the other included features, not causal
        effects.
      </p>
    </div>
  );
}

export default function App() {
  const [activeCalibration, setActiveCalibration] = useState(90);

  const coefficients = useMemo(() => {
    return data.coefficients
      .filter(
        (item) =>
          item.feature &&
          !item.feature.startsWith('beta_0') &&
          Number.isFinite(item.post_mean)
      );
  }, []);

  const selectedCalibration =
    calibration.find((row) => row.nominal_pct === activeCalibration) ??
    calibration[2];

  const metrics = data.metrics;
  const dataset = data.dataset;

  return (
    <main className="page">
      <style>{`
        * {
          box-sizing: border-box;
        }

        body {
          margin: 0;
          background: ${COLORS.paper};
          color: ${COLORS.ink};
          font-family: Inter, ui-sans-serif, system-ui, -apple-system,
            BlinkMacSystemFont, "Segoe UI", sans-serif;
        }

        button {
          font: inherit;
        }

        .page {
          max-width: 1180px;
          margin: 0 auto;
          padding: 46px 42px 70px;
        }

        .topline {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding-bottom: 15px;
          border-bottom: 1px solid ${COLORS.line};
          color: ${COLORS.muted};
          font-size: 11px;
          letter-spacing: .12em;
          text-transform: uppercase;
        }

        .status {
          color: ${COLORS.green};
          font-weight: 700;
        }

        .hero {
          padding: 45px 0 34px;
          max-width: 850px;
        }

        .eyebrow {
          color: ${COLORS.amber};
          font-size: 11px;
          letter-spacing: .14em;
          font-weight: 700;
          text-transform: uppercase;
          margin-bottom: 14px;
        }

        h1 {
          margin: 0;
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(34px, 5vw, 54px);
          line-height: 1.08;
          letter-spacing: -.035em;
          font-weight: 500;
          color: ${COLORS.green};
        }

        .hero-description {
          max-width: 760px;
          color: #505B53;
          font-size: 15px;
          line-height: 1.75;
          margin-top: 20px;
        }

        .metadata {
          display: flex;
          flex-wrap: wrap;
          gap: 9px 22px;
          color: ${COLORS.muted};
          font-size: 11px;
          margin-top: 22px;
        }

        .metadata span::before {
          content: "·";
          margin-right: 8px;
          color: ${COLORS.amber};
          font-weight: 800;
        }

        .question-panel {
          background: ${COLORS.green};
          color: white;
          padding: 24px 27px;
          margin: 8px 0 36px;
          display: grid;
          grid-template-columns: 145px 1fr;
          gap: 22px;
          align-items: start;
        }

        .question-label {
          color: #D9B98A;
          text-transform: uppercase;
          letter-spacing: .12em;
          font-size: 10px;
          font-weight: 700;
          padding-top: 4px;
        }

        .question-text {
          font-family: Georgia, "Times New Roman", serif;
          font-size: 19px;
          line-height: 1.5;
        }

        .section {
          padding: 31px 0 35px;
          border-top: 1px solid ${COLORS.line};
        }

        .section-heading {
          display: flex;
          gap: 18px;
          align-items: flex-start;
          margin-bottom: 25px;
        }

        .section-number {
          color: ${COLORS.amber};
          font-family: Georgia, serif;
          font-size: 24px;
          line-height: 1;
          padding-top: 3px;
        }

        h2 {
          margin: 0;
          color: ${COLORS.green};
          font-family: Georgia, "Times New Roman", serif;
          font-size: 25px;
          font-weight: 500;
          letter-spacing: -.02em;
        }

        .section-heading p {
          margin: 6px 0 0;
          color: ${COLORS.muted};
          font-size: 12px;
          line-height: 1.6;
        }

        .metrics-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          border-top: 1px solid ${COLORS.line};
          border-bottom: 1px solid ${COLORS.line};
          margin-bottom: 26px;
        }

        .metric {
          padding: 19px 18px 18px 0;
          border-right: 1px solid ${COLORS.line};
          margin-right: 18px;
        }

        .metric:last-child {
          border-right: 0;
          margin-right: 0;
        }

        .metric-label {
          color: ${COLORS.muted};
          text-transform: uppercase;
          letter-spacing: .08em;
          font-size: 10px;
          font-weight: 700;
        }

        .metric-value {
          font-family: Georgia, serif;
          font-size: 29px;
          color: ${COLORS.green};
          margin-top: 8px;
          line-height: 1.15;
        }

        .metric-unit {
          font-family: inherit;
          font-size: 14px;
          margin-left: 4px;
          color: ${COLORS.muted};
        }

        .metric-note {
          color: ${COLORS.muted};
          font-size: 10px;
          margin-top: 7px;
          line-height: 1.5;
        }

        .two-column {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 32px;
        }

        .subheading {
          color: ${COLORS.green};
          font-size: 13px;
          font-weight: 700;
          margin: 0 0 6px;
        }

        .subtext {
          color: ${COLORS.muted};
          font-size: 11px;
          line-height: 1.55;
          margin: 0 0 15px;
        }

        .plot-wrap {
          width: 100%;
          max-width: 560px;
        }

        .plot-wrap svg {
          display: block;
          width: 100%;
          height: auto;
          overflow: visible;
        }

        .plot-hint {
          color: ${COLORS.muted};
          font-size: 10px;
          margin-top: 4px;
        }

        .detail-strip {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
          background: #EFEEE8;
          padding: 15px 17px;
          margin-top: 15px;
        }

        .detail-label {
          color: ${COLORS.muted};
          font-size: 9px;
          text-transform: uppercase;
          letter-spacing: .08em;
          margin-bottom: 5px;
        }

        .detail-value {
          font-family: Georgia, serif;
          font-size: 19px;
          color: ${COLORS.green};
        }

        .interpretation {
          border-left: 3px solid ${COLORS.amber};
          padding: 12px 16px;
          margin-top: 23px;
          background: ${COLORS.amberLight};
          color: #57452F;
          font-size: 12px;
          line-height: 1.7;
        }

        .control-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
          margin: 14px 0 18px;
        }

        .control-label {
          color: ${COLORS.muted};
          font-size: 10px;
          text-transform: uppercase;
          letter-spacing: .08em;
          font-weight: 700;
        }

        .segmented {
          display: flex;
          flex-wrap: wrap;
          gap: 4px;
          background: #ECEBE5;
          padding: 3px;
        }

        .segmented button {
          border: 0;
          background: transparent;
          color: ${COLORS.muted};
          padding: 7px 11px;
          font-size: 10px;
          cursor: pointer;
        }

        .segmented button.active {
          background: white;
          color: ${COLORS.green};
          font-weight: 700;
          box-shadow: 0 1px 3px #00000012;
        }

        .coefficient-list {
          display: flex;
          flex-direction: column;
          gap: 10px;
          margin-top: 20px;
        }

        .coefficient-row {
          display: grid;
          grid-template-columns: 145px 1fr 65px;
          gap: 12px;
          align-items: center;
        }

        .coefficient-name {
          font-size: 11px;
          color: ${COLORS.ink};
          overflow-wrap: anywhere;
        }

        .coefficient-track {
          height: 15px;
          position: relative;
          background: #EFEEE8;
        }

        .coefficient-zero {
          position: absolute;
          left: 50%;
          top: -3px;
          bottom: -3px;
          width: 1px;
          background: ${COLORS.muted};
        }

        .coefficient-bar {
          position: absolute;
          top: 3px;
          height: 9px;
        }

        .coefficient-bar.positive {
          background: ${COLORS.green};
        }

        .coefficient-bar.negative {
          background: ${COLORS.amber};
        }

        .coefficient-value {
          text-align: right;
          font-size: 11px;
          font-variant-numeric: tabular-nums;
          color: ${COLORS.muted};
        }

        .small-note {
          color: ${COLORS.muted};
          font-size: 10px;
          line-height: 1.6;
          margin-top: 16px;
        }

        .model-box {
          background: #EFEEE8;
          padding: 22px 25px;
          margin-top: 14px;
        }

        .equation {
          font-family: Georgia, "Times New Roman", serif;
          font-size: 20px;
          color: ${COLORS.green};
          line-height: 1.7;
          overflow-wrap: anywhere;
        }

        .model-details {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
          margin-top: 20px;
          padding-top: 17px;
          border-top: 1px solid ${COLORS.line};
        }

        .model-detail-title {
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: .08em;
          color: ${COLORS.amber};
          margin-bottom: 8px;
        }

        .model-detail-text {
          color: #515B54;
          font-size: 11px;
          line-height: 1.7;
        }

        .data-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 11px;
          margin-top: 12px;
        }

        .data-table th {
          text-align: left;
          color: ${COLORS.muted};
          font-weight: 700;
          font-size: 9px;
          text-transform: uppercase;
          letter-spacing: .07em;
          border-bottom: 1px solid ${COLORS.line};
          padding: 10px 8px;
        }

        .data-table td {
          padding: 11px 8px;
          border-bottom: 1px solid ${COLORS.line};
          color: ${COLORS.ink};
          font-variant-numeric: tabular-nums;
        }

        .data-table td:first-child {
          color: ${COLORS.green};
          font-weight: 700;
        }

        .data-table td:not(:first-child),
        .data-table th:not(:first-child) {
          text-align: right;
        }

        .footnote {
          color: ${COLORS.muted};
          font-size: 10px;
          line-height: 1.65;
          margin-top: 15px;
        }

        .footer {
          border-top: 1px solid ${COLORS.line};
          padding-top: 20px;
          margin-top: 20px;
          display: flex;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
          color: ${COLORS.muted};
          font-size: 10px;
        }

        .footer a {
          color: ${COLORS.green};
          text-decoration-color: #A7B3A9;
        }

        @media (max-width: 760px) {
          .page {
            padding: 25px 19px 45px;
          }

          .hero {
            padding: 32px 0 25px;
          }

          .question-panel {
            grid-template-columns: 1fr;
            gap: 9px;
            padding: 20px;
          }

          .metrics-grid {
            grid-template-columns: repeat(2, 1fr);
          }

          .metric:nth-child(2) {
            border-right: 0;
          }

          .metric:nth-child(3),
          .metric:nth-child(4) {
            border-top: 1px solid ${COLORS.line};
          }

          .two-column {
            grid-template-columns: 1fr;
            gap: 30px;
          }

          .model-details {
            grid-template-columns: 1fr;
            gap: 15px;
          }

          .coefficient-row {
            grid-template-columns: 100px 1fr 55px;
            gap: 7px;
          }

          .detail-strip {
            grid-template-columns: 1fr;
            gap: 13px;
          }

          .topline {
            font-size: 9px;
          }
        }
      `}</style>

      <div className="topline">
        <span>Probability for AI · Final Project</span>
        <span className="status">Validation analysis</span>
      </div>

      <header className="hero">
        <div className="eyebrow">Bayesian modelling · Protein thermostability</div>
        <h1>
          Predicting protein melting temperature under uncertainty
        </h1>
        <p className="hero-description">
          A Bayesian linear regression model estimates protein melting
          temperature from amino acid composition and sequence length. The
          analysis examines not only predictive performance, but also whether
          posterior uncertainty reflects increasing distance from the training
          feature distribution.
        </p>
        <div className="metadata">
          <span>{dataset.train_n.toLocaleString()} training observations</span>
          <span>{dataset.val_n.toLocaleString()} validation observations</span>
          <span>20 standardized features</span>
          <span>Gibbs sampling</span>
        </div>
      </header>

      <div className="question-panel">
        <div className="question-label">Research question</div>
        <div className="question-text">
          Can Bayesian linear regression predict protein melting temperature
          from sequence composition, and do its uncertainty estimates become
          more informative for proteins that are distant from the training
          distribution?
        </div>
      </div>

      <section className="section">
        <SectionHeading
          number="01"
          title="Predictive performance"
          subtitle="Bayesian regression compared with ordinary least squares on the validation set"
        />

        <div className="metrics-grid">
          <Metric
            label="Bayesian MAE"
            value={fmt(metrics.bayes_mae, 3)}
            unit="°C"
            note="Mean absolute error"
          />
          <Metric
            label="Bayesian RMSE"
            value={fmt(metrics.bayes_rmse, 3)}
            unit="°C"
            note="Root mean squared error"
          />
          <Metric
            label="OLS MAE"
            value={fmt(metrics.ols_mae, 3)}
            unit="°C"
            note="Reference model"
          />
          <Metric
            label="OLS RMSE"
            value={fmt(metrics.ols_rmse, 3)}
            unit="°C"
            note="Reference model"
          />
        </div>

        <div className="two-column">
          <div>
            <h3 className="subheading">Point prediction comparison</h3>
            <p className="subtext">
              The Bayesian and frequentist models produce nearly identical
              validation errors.
            </p>

            <table className="data-table">
              <thead>
                <tr>
                  <th>Metric</th>
                  <th>Bayesian</th>
                  <th>OLS</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>MAE (°C)</td>
                  <td>{fmt(metrics.bayes_mae, 4)}</td>
                  <td>{fmt(metrics.ols_mae, 4)}</td>
                </tr>
                <tr>
                  <td>RMSE (°C)</td>
                  <td>{fmt(metrics.bayes_rmse, 4)}</td>
                  <td>{fmt(metrics.ols_rmse, 4)}</td>
                </tr>
                <tr>
                  <td>Log₁₀ score</td>
                  <td>{fmt(metrics.bayes_score_log10, 4)}</td>
                  <td>{fmt(metrics.ols_score_log10, 4)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div>
            <h3 className="subheading">Interpretation</h3>
            <p className="subtext">
              The Bayesian model does not meaningfully improve point prediction
              over OLS. Its potential contribution is instead the posterior
              distribution and the uncertainty information it provides.
            </p>
            <div className="interpretation">
              The validation results do not support a claim of superior
              predictive accuracy from Bayesian estimation alone. The more
              relevant question is whether its uncertainty estimates identify
              less reliable predictions.
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <SectionHeading
          number="02"
          title="Predictive uncertainty and calibration"
          subtitle="Observed interval coverage compared with nominal posterior predictive coverage"
        />

        <div className="metrics-grid">
          <Metric
            label="Mean calibration gap"
            value={fmt(meanCalibrationGap, 2)}
            unit="pp"
            note="Average absolute coverage gap"
          />
          <Metric
            label="50% coverage"
            value={fmt(coverage50, 2)}
            unit="%"
            note="Observed validation coverage"
          />
          <Metric
            label="90% coverage"
            value={fmt(coverage90, 2)}
            unit="%"
            note="Observed validation coverage"
          />
          <Metric
            label="95% coverage"
            value={fmt(coverage95, 2)}
            unit="%"
            note="Observed validation coverage"
          />
        </div>

        <div className="two-column">
          <div>
            <h3 className="subheading">Calibration curve</h3>
            <p className="subtext">
              Points closer to the diagonal indicate closer agreement between
              nominal and observed coverage.
            </p>

            <CalibrationPlot
              selected={activeCalibration}
              onSelect={setActiveCalibration}
            />

            <div className="detail-strip">
              <div>
                <div className="detail-label">Nominal coverage</div>
                <div className="detail-value">
                  {selectedCalibration.nominal_pct}%
                </div>
              </div>
              <div>
                <div className="detail-label">Observed coverage</div>
                <div className="detail-value">
                  {fmt(selectedCalibration.observed_pct, 2)}%
                </div>
              </div>
              <div>
                <div className="detail-label">Mean interval width</div>
                <div className="detail-value">
                  {fmt(selectedCalibration.avg_width_c, 2)}°C
                </div>
              </div>
            </div>
          </div>

          <div>
            <h3 className="subheading">Calibration measurements</h3>
            <p className="subtext">
              Coverage and average predictive interval width at each nominal
              level.
            </p>

            <table className="data-table">
              <thead>
                <tr>
                  <th>Nominal</th>
                  <th>Observed</th>
                  <th>Gap (pp)</th>
                  <th>Width (°C)</th>
                </tr>
              </thead>
              <tbody>
                {calibration.map((row) => (
                  <tr key={row.nominal_pct}>
                    <td>{row.nominal_pct}%</td>
                    <td>{fmt(row.observed_pct, 2)}%</td>
                    <td>{signed(row.signed_gap_pp, 2)}</td>
                    <td>{fmt(row.avg_width_c, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="interpretation">
              The 90% predictive interval achieves approximately 90.2% observed
              coverage. The 50% interval covers more observations than its
              nominal target, while the 95% interval shows slight
              undercoverage.
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <SectionHeading
          number="03"
          title="Uncertainty across feature-space distance"
          subtitle="Does predictive reliability change for observations farther from the training distribution?"
        />

        <div className="two-column">
          <div>
            <h3 className="subheading">90% coverage by distance quartile</h3>
            <p className="subtext">
              Validation observations are grouped by Mahalanobis distance in
              standardized feature space.
            </p>

            <DistancePlot />

            <div className="interpretation">
              Observed coverage decreases as distance from the training
              distribution increases. The farthest quartile reaches only
              83.7% coverage for nominal 90% intervals.
            </div>
          </div>

          <div>
            <h3 className="subheading">Uncertainty diagnostics</h3>
            <p className="subtext">
              Comparison of posterior epistemic uncertainty and total
              predictive uncertainty.
            </p>

            <div className="metrics-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
              <Metric
                label="Mean epistemic SD"
                value={fmt(meanEpistemicSd, 4)}
                unit="°C"
                note="Posterior parameter uncertainty"
              />
              <Metric
                label="Mean predictive SD"
                value={fmt(meanPredictiveSd, 4)}
                unit="°C"
                note="Total predictive uncertainty"
              />
            </div>

            <div className="metrics-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
              <Metric
                label="Residual SD"
                value={fmt(sigmaMean, 4)}
                unit="°C"
                note={`95% interval: ${fmt(sigmaLow, 3)}–${fmt(sigmaHigh, 3)}`}
              />
              <Metric
                label="Distance correlation"
                value={fmt(mahalanobisEpistemicCorrelation, 4)}
                note="Mahalanobis distance vs epistemic SD"
              />
            </div>

            <p className="small-note">
              Epistemic SD represents uncertainty in the estimated regression
              function. Residual SD represents unexplained observation-level
              variation. Predictive uncertainty includes both sources.
            </p>
          </div>
        </div>

        <div className="interpretation">
          Mahalanobis distance is strongly associated with epistemic standard
          deviation, but epistemic uncertainty remains small relative to
          residual variation. Consequently, total predictive uncertainty
          changes little even as feature-space distance increases. This
          distinction matters: detecting unfamiliar feature combinations does
          not necessarily mean the model's total predictive intervals widen
          enough to remain calibrated.
        </div>
      </section>

      <section className="section">
        <SectionHeading
          number="04"
          title="Posterior coefficient estimates"
          subtitle="Estimated associations between standardized sequence features and melting temperature"
        />

        <p className="subtext">
          The coefficient plot displays posterior means from the fitted
          Bayesian linear regression. Use the controls to inspect positive and
          negative associations.
        </p>

        <CoefficientPlot coefficients={coefficients} />
      </section>

      <section className="section">
        <SectionHeading
          number="05"
          title="Model specification"
          subtitle="Likelihood, prior assumptions and inference procedure"
        />

        <div className="model-box">
          <div className="equation">
            Tᵢ | β, σ² ~ Normal(β₀ + xᵢᵀβ, σ²)
          </div>
          <div className="model-details">
            <div>
              <div className="model-detail-title">Likelihood</div>
              <div className="model-detail-text">
                Melting temperature is modelled as a normally distributed
                response conditional on standardized sequence features.
              </div>
            </div>
            <div>
              <div className="model-detail-title">Coefficient priors</div>
              <div className="model-detail-text">
                β₀ ~ Normal(50, 15²)
                <br />
                βⱼ ~ Normal(0, 2.5²)
              </div>
            </div>
            <div>
              <div className="model-detail-title">Variance prior</div>
              <div className="model-detail-text">
                σ² ~ Inverse-Gamma(2, 50)
                <br />
                Posterior inference via Gibbs sampling.
              </div>
            </div>
          </div>
        </div>

        <div className="two-column" style={{ marginTop: 25 }}>
          <div>
            <h3 className="subheading">Feature construction</h3>
            <p className="subtext">
              The model uses 19 standard amino acid proportions and log
              sequence length, giving 20 predictors. Leucine is omitted as the
              reference category to avoid perfect compositional
              multicollinearity. The proportions are renormalized after
              excluding non-standard U residues.
            </p>
          </div>

          <div>
            <h3 className="subheading">Inference</h3>
            <p className="subtext">
              Gibbs sampling uses 8,000 iterations, with 2,000 burn-in
              iterations and thinning by 2, retaining 3,000 posterior draws.
              Prior sensitivity was examined using alternative coefficient
              prior scales.
            </p>
          </div>
        </div>
      </section>

      <section className="section">
        <SectionHeading
          number="06"
          title="Data and evaluation status"
          subtitle="Dataset provenance and separation of validation from final testing"
        />

        <div className="metrics-grid">
          <Metric
            label="Training set"
            value={dataset.train_n.toLocaleString()}
            note="Used for model fitting"
          />
          <Metric
            label="Validation set"
            value={dataset.val_n.toLocaleString()}
            note="Used for model assessment"
          />
          <Metric
            label="Locked test set"
            value={dataset.locked_test_n.toLocaleString()}
            note="Reserved for final evaluation"
          />
          <Metric
            label="Initial belief"
            value={`${data.initial_belief_pct}%`}
            note="Prior belief about uncertainty value"
          />
        </div>

        <div className="interpretation">
          All reported performance and calibration results on this page refer
          to the validation set. The locked test set has not been evaluated.
          Its results should only be added after the modelling decisions and
          validation analysis are finalized.
        </div>

        <p className="footnote">
          Dataset: TmProt / Meltome Atlas, derived from thermal proteome
          profiling measurements. These measurements are experimental
          thermostability proxies and should not automatically be interpreted
          as intrinsic melting temperatures of purified proteins.
        </p>

        <p className="footnote">
          Feature-space distance measures distributional distance in the
          standardized predictor space. It is not a direct measure of sequence
          homology or biological novelty.
        </p>
      </section>

      <footer className="footer">
        <span>Bayesian protein thermostability analysis</span>
        <a href={dataset.url} target="_blank" rel="noreferrer">
          Dataset source
        </a>
      </footer>
    </main>
  );
}