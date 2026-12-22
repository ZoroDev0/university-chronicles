import { useState } from 'react';

const MONTHS_2025 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_2026 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];
const WEEK_DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

// Build a smooth cubic-bezier SVG path through a list of { x, y } points
function buildSmoothPath(points) {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let path = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midX = (p0.x + p1.x) / 2;
    path += ` C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return path;
}

function AnalyticsView({ achievements, students }) {
  const [chartScope, setChartScope] = useState('2026'); // '2026' | '2025' | 'weekly'
  const [hoveredIdx, setHoveredIdx] = useState(null);

  // Compute series data based on selected scope
  const series = (() => {
    if (chartScope === 'weekly') {
      return WEEK_DAYS.map((day, idx) => {
        const count = achievements.filter(
          (item) => new Date(item.timestamp || Date.now()).getDay() === ((idx + 1) % 7)
        ).length;
        return { label: day, value: count };
      });
    }

    const targetYear = chartScope === '2025' ? 2025 : 2026;
    const months = targetYear === 2025 ? MONTHS_2025 : MONTHS_2026;
    return months.map((m) => ({
      label: m.toLowerCase(),
      value: achievements.filter(
        (item) => item.year === targetYear && item.month === m
      ).length,
    }));
  })();

  const maxVal = Math.max(...series.map((s) => s.value), 5);
  const svgWidth = 720;
  const svgHeight = 230;
  const padLeft = 42;
  const padRight = 32;
  const padTop = 36;
  const padBottom = 34;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;

  const points = series.map((item, idx) => {
    const x =
      series.length === 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (series.length - 1)) * plotW;
    const y = padTop + plotH - (item.value / maxVal) * plotH;
    return { ...item, x, y };
  });

  const linePath = buildSmoothPath(points);
  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x} ${padTop + plotH} L ${points[0].x} ${padTop + plotH} Z`
      : '';

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
    value: Math.round(maxVal * ratio),
    y: padTop + plotH - ratio * plotH,
  }));

  const departments = ['CSE', 'IT', 'ECE', 'AI & DS', 'MECH'];
  const deptStats = departments.map((dept) => {
    const deptStudents = students.filter((s) => s.department === dept).length;
    const deptAwards = achievements.filter((a) => a.department === dept).length;
    return { dept, deptStudents, deptAwards };
  });
  const maxAwards = Math.max(...deptStats.map((d) => d.deptAwards), 1);

  const categoryTotals = [
    {
      name: 'Academic',
      count: achievements.filter((a) => a.category === 'Academic').length,
      color: '#2563eb',
    },
    {
      name: 'Technical',
      count: achievements.filter((a) => a.category === 'Technical').length,
      color: '#6d28d9',
    },
    {
      name: 'Sports',
      count: achievements.filter((a) => a.category === 'Sports').length,
      color: '#16a34a',
    },
  ];
  const total = Math.max(achievements.length, 1);

  return (
    <div className="analytics-stack">
      <section className="panel spline-panel" aria-label="Achievement Velocity Graph">
        <div className="panel-header wrap">
          <div>
            <h3>Achievement Velocity &amp; Insights</h3>
            <p className="panel-sub">
              High-level smooth trend across {chartScope === 'weekly' ? 'days of the week' : `${chartScope} months`}
            </p>
          </div>

          <div className="filter-group" role="group" aria-label="Select analytics scope">
            {[
              { id: '2026', label: '2026 (Till Nov)' },
              { id: '2025', label: '2025 Full Year' },
              { id: 'weekly', label: 'Weekly (Mon–Sun)' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`filter-pill ${chartScope === opt.id ? 'filter-pill-active' : ''}`}
                onClick={() => setChartScope(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="spline-svg-wrap">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="spline-svg"
            role="img"
            aria-label="Smooth achievement trend line chart"
          >
            <defs>
              <linearGradient id="splineAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#18181b" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#18181b" stopOpacity="0.0" />
              </linearGradient>
              <filter id="pillShadow" x="-20%" y="-20%" width="140%" height="160%">
                <feDropShadow dx="0" dy="3" stdDeviation="3" floodOpacity="0.12" />
              </filter>
            </defs>

            {yTicks.map((tick) => (
              <g key={tick.y}>
                <line
                  x1={padLeft}
                  y1={tick.y}
                  x2={svgWidth - padRight}
                  y2={tick.y}
                  stroke="#f1f5f9"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 14}
                  y={tick.y + 4}
                  textAnchor="end"
                  className="spline-axis-text"
                >
                  {tick.value}
                </text>
              </g>
            ))}

            {areaPath && <path d={areaPath} fill="url(#splineAreaGrad)" />}

            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke="#18181b"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            )}

            {points.map((pt, idx) => {
              const isHovered = hoveredIdx === idx;
              return (
                <g
                  key={pt.label}
                  className="spline-node-group"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                >
                  <g
                    transform={`translate(${pt.x}, ${pt.y - 22})`}
                    filter="url(#pillShadow)"
                  >
                    <rect
                      x="-18"
                      y="-12"
                      width="36"
                      height="20"
                      rx="10"
                      fill={isHovered ? '#18181b' : '#ffffff'}
                    />
                    <text
                      x="0"
                      y="2"
                      textAnchor="middle"
                      className="spline-badge-text"
                      fill={isHovered ? '#ffffff' : '#18181b'}
                    >
                      {pt.value}
                    </text>
                  </g>

                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isHovered ? 6.5 : 4.8}
                    fill="#18181b"
                    stroke="#ffffff"
                    strokeWidth="2"
                  />

                  <text
                    x={pt.x}
                    y={svgHeight - 8}
                    textAnchor="middle"
                    className="spline-axis-text"
                  >
                    {pt.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </section>

      <div className="analytics-layout">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h3>Department Performance</h3>
              <p className="panel-sub">Achievements distributed across 5 engineering departments</p>
            </div>
          </div>

          <div className="dept-bars">
            {deptStats.map((item) => {
              const width = Math.round((item.deptAwards / maxAwards) * 100);
              return (
                <div key={item.dept} className="dept-row">
                  <div className="dept-row-top">
                    <strong>{item.dept}</strong>
                    <span>
                      {item.deptAwards} awards · {item.deptStudents} students
                    </span>
                  </div>
                  <div className="dept-track">
                    <div
                      className="dept-fill"
                      style={{ width: `${Math.max(width, 6)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <h3>Category Share</h3>
              <p className="panel-sub">Proportion of Academic, Technical, and Sports records</p>
            </div>
          </div>

          <div className="category-share-list">
            {categoryTotals.map((cat) => {
              const pct = achievements.length > 0 ? Math.round((cat.count / total) * 100) : 0;
              return (
                <div key={cat.name} className="share-item">
                  <div className="share-meta">
                    <span>{cat.name}</span>
                    <strong>
                      {cat.count} ({pct}%)
                    </strong>
                  </div>
                  <div className="dept-track">
                    <div
                      className="dept-fill"
                      style={{ width: `${pct}%`, backgroundColor: cat.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

export default AnalyticsView;
