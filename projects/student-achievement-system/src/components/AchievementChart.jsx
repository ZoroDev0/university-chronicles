import { useState } from 'react';

const MONTH_WINDOWS = {
  Month: ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'],
  Year: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'],
  Week: ['Academic', 'Technical', 'Sports'],
  Day: ['Verified', 'Featured', 'Pending'],
};

function AchievementChart({
  achievements,
  timeframe,
  onExpandAnalytics,
  onBarSelectCategory,
}) {
  const [activeKey, setActiveKey] = useState(null);

  const keys = MONTH_WINDOWS[timeframe] || MONTH_WINDOWS.Month;

  const chartData = keys.map((key) => {
    let items = [];
    if (timeframe === 'Week') {
      items = achievements.filter((item) => item.category === key);
    } else if (timeframe === 'Day') {
      items = achievements.filter((item) => (item.status || 'Verified') === key);
    } else {
      items = achievements.filter((item) => item.month === key);
    }

    return {
      key,
      count: items.length,
      academic: items.filter((i) => i.category === 'Academic').length,
      technical: items.filter((i) => i.category === 'Technical').length,
      sports: items.filter((i) => i.category === 'Sports').length,
    };
  });

  const maxCount = Math.max(...chartData.map((d) => d.count), 1);
  const selectedData =
    chartData.find((d) => d.key === activeKey) ||
    chartData[Math.min(2, chartData.length - 1)] ||
    chartData[0];

  return (
    <section className="panel chart-panel" aria-label="Achievement Trends Chart">
      <div className="panel-header">
        <div>
          <h3>Achievement Activity</h3>
          <p className="panel-sub">
            {timeframe} view · {selectedData.key}: {selectedData.count} records (
            {selectedData.academic} Academic, {selectedData.technical} Tech,{' '}
            {selectedData.sports} Sports)
          </p>
        </div>
        {onExpandAnalytics && (
          <button
            type="button"
            className="icon-circle-btn"
            onClick={onExpandAnalytics}
            aria-label="Open detailed analytics"
            title="View full analytics"
          >
            ↗
          </button>
        )}
      </div>

      <div className="bar-chart-area">
        <div className="y-axis-labels" aria-hidden="true">
          <span>{maxCount}</span>
          <span>{Math.ceil(maxCount * 0.75)}</span>
          <span>{Math.ceil(maxCount * 0.5)}</span>
          <span>{Math.ceil(maxCount * 0.25)}</span>
          <span>0</span>
        </div>

        <div
          className="bars-container"
          style={{ gridTemplateColumns: `repeat(${chartData.length}, minmax(0, 1fr))` }}
        >
          {chartData.map((item) => {
            const heightPercent = Math.max(
              Math.round((item.count / maxCount) * 100),
              item.count > 0 ? 18 : 6
            );
            const isHighlighted = selectedData.key === item.key;

            return (
              <button
                key={item.key}
                type="button"
                className="bar-column"
                onClick={() => {
                  setActiveKey(item.key);
                  if (timeframe === 'Week' && onBarSelectCategory) {
                    onBarSelectCategory(item.key);
                  }
                }}
                aria-label={`${item.key}: ${item.count} achievements`}
              >
                <div className="bar-track">
                  <div
                    className={`bar-pill ${isHighlighted ? 'bar-pill-highlighted' : ''}`}
                    style={{ height: `${heightPercent}%` }}
                  >
                    <span className="bar-tooltip">{item.count}</span>
                  </div>
                </div>
                <span
                  className={`bar-label ${isHighlighted ? 'bar-label-active' : ''}`}
                >
                  {item.key}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default AchievementChart;
