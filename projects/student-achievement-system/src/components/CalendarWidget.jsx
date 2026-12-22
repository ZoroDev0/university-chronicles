import { useState } from 'react';

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function formatShortDate(date) {
  return `${date.getDate()} ${SHORT_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

function CalendarWidget({
  achievements,
  events,
  selectedDate,
  onSelectDate,
  onAddOnDate,
}) {
  const [windowStart, setWindowStart] = useState(() => {
    const start = new Date(selectedDate);
    start.setDate(start.getDate() - 2);
    return start;
  });

  // Build 5 consecutive real Date objects starting at windowStart
  const visibleDays = Array.from({ length: 5 }, (_, idx) => {
    const d = new Date(windowStart);
    d.setDate(windowStart.getDate() + idx);
    return d;
  });

  const shiftDays = (delta) => {
    const nextStart = new Date(windowStart);
    nextStart.setDate(nextStart.getDate() + delta);
    setWindowStart(nextStart);
  };

  const selectedDateStr = formatShortDate(selectedDate);
  const matchingAchievements = achievements.filter(
    (item) => item.date === selectedDateStr
  );
  const matchingEvent = events.find(
    (ev) =>
      ev.day === selectedDate.getDate() &&
      ev.month === selectedDate.getMonth()
  );

  const verifiedCount = achievements.filter(
    (item) => item.status === 'Verified' || item.status === 'Featured'
  ).length;
  const verificationRate =
    achievements.length > 0
      ? Math.round((verifiedCount / achievements.length) * 100)
      : 0;

  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset =
    circumference - (verificationRate / 100) * circumference;

  const headerLabel = selectedDate.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="right-widgets">
      <section className="panel calendar-panel" aria-label="Academic Calendar">
        <div className="calendar-header">
          <button
            type="button"
            className="calendar-nav-btn"
            onClick={() => shiftDays(-5)}
            aria-label="Previous 5 days"
          >
            ‹
          </button>
          <h3>{headerLabel}</h3>
          <button
            type="button"
            className="calendar-nav-btn"
            onClick={() => shiftDays(5)}
            aria-label="Next 5 days"
          >
            ›
          </button>
        </div>

        <div className="calendar-strip">
          {visibleDays.map((dayObj) => {
            const isSelected =
              dayObj.toDateString() === selectedDate.toDateString();
            const dayLabel = dayObj.toLocaleDateString('en-US', {
              weekday: 'short',
            });
            const dateStr = formatShortDate(dayObj);
            const hasActivity =
              achievements.some((a) => a.date === dateStr) ||
              events.some(
                (ev) =>
                  ev.day === dayObj.getDate() &&
                  ev.month === dayObj.getMonth()
              );

            return (
              <button
                key={dayObj.toISOString()}
                type="button"
                className={`day-pill ${isSelected ? 'day-pill-active' : ''}`}
                onClick={() => onSelectDate(dayObj)}
              >
                <span className="day-name">{dayLabel}</span>
                <span className="day-num">{dayObj.getDate()}</span>
                {hasActivity && (
                  <span
                    className={`day-indicator ${isSelected ? 'light' : ''}`}
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="calendar-event-note">
          <span className="event-dot" aria-hidden="true" />
          <div className="event-text">
            {matchingEvent ? (
              <>
                <strong>{matchingEvent.title}</strong>
                <span>
                  {selectedDateStr} · {matchingEvent.category} ·{' '}
                  {matchingEvent.count} participants
                </span>
              </>
            ) : matchingAchievements.length > 0 ? (
              <>
                <strong>
                  {matchingAchievements.length} Achievement
                  {matchingAchievements.length > 1 ? 's' : ''} on {selectedDateStr}
                </strong>
                <span>{matchingAchievements[0].title}</span>
              </>
            ) : (
              <>
                <strong>{selectedDateStr}</strong>
                <span>No scheduled events · Click + to add an award</span>
              </>
            )}
          </div>
          {onAddOnDate && (
            <button
              type="button"
              className="btn-table-action"
              onClick={() => onAddOnDate(selectedDateStr)}
              title={`Add achievement for ${selectedDateStr}`}
            >
              + Add
            </button>
          )}
        </div>
      </section>

      <section className="panel ring-panel" aria-label="Verification Growth">
        <div className="ring-info">
          <h3>Verification Rate</h3>
          <p className="trend-up">
            {verifiedCount} of {achievements.length}{' '}
            <span>verified or featured</span>
          </p>
        </div>
        <div className="progress-ring-wrap">
          <svg width="64" height="64" viewBox="0 0 64 64">
            <circle
              cx="32"
              cy="32"
              r={radius}
              fill="none"
              stroke="#e5e7eb"
              strokeWidth="6"
            />
            <circle
              cx="32"
              cy="32"
              r={radius}
              fill="none"
              stroke="#52525b"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeOffset}
              transform="rotate(-90 32 32)"
              style={{ transition: 'stroke-dashoffset 0.5s ease' }}
            />
          </svg>
          <span className="ring-value">{verificationRate}%</span>
        </div>
      </section>
    </div>
  );
}

export default CalendarWidget;
