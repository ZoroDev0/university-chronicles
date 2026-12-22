import { useState } from 'react';

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function formatShortDate(date) {
  return `${date.getDate()} ${SHORT_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

function FullCalendarView({
  achievements,
  events,
  selectedDate,
  onSelectDate,
  onAddOnDate,
}) {
  const [viewMonth, setViewMonth] = useState(
    () => new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1)
  );

  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const firstDayOffset = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < firstDayOffset; i += 1) cells.push(null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(new Date(year, month, day));
  }

  const changeMonth = (delta) => {
    setViewMonth(new Date(year, month + delta, 1));
  };

  const selectedDateStr = formatShortDate(selectedDate);
  const dayAchievements = achievements.filter(
    (item) => item.date === selectedDateStr
  );
  const dayEvents = events.filter(
    (ev) => ev.day === selectedDate.getDate() && ev.month === selectedDate.getMonth()
  );

  return (
    <div className="calendar-full-view">
      <section className="panel" aria-label="Full Month Calendar">
        <div className="calendar-header">
          <button
            type="button"
            className="calendar-nav-btn"
            onClick={() => changeMonth(-1)}
            aria-label="Previous month"
          >
            ‹
          </button>
          <h3>
            {viewMonth.toLocaleDateString('en-US', {
              month: 'long',
              year: 'numeric',
            })}
          </h3>
          <button
            type="button"
            className="calendar-nav-btn"
            onClick={() => changeMonth(1)}
            aria-label="Next month"
          >
            ›
          </button>
        </div>

        <div className="month-weekdays">
          {WEEKDAYS.map((wd) => (
            <span key={wd}>{wd}</span>
          ))}
        </div>

        <div className="month-grid">
          {cells.map((cellDate, idx) => {
            if (!cellDate) {
              return <div key={`empty-${idx}`} className="month-cell-empty" />;
            }

            const dateStr = formatShortDate(cellDate);
            const countAwards = achievements.filter(
              (a) => a.date === dateStr
            ).length;
            const hasEvent = events.some(
              (ev) =>
                ev.day === cellDate.getDate() &&
                ev.month === cellDate.getMonth()
            );
            const isSelected =
              cellDate.toDateString() === selectedDate.toDateString();

            return (
              <button
                key={dateStr}
                type="button"
                className={`month-cell ${isSelected ? 'month-cell-active' : ''}`}
                onClick={() => onSelectDate(cellDate)}
              >
                <span>{cellDate.getDate()}</span>
                {(countAwards > 0 || hasEvent) && (
                  <span
                    className={`cell-dot ${isSelected ? 'light' : ''}`}
                    title={`${countAwards} achievements`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </section>

      <section className="panel">
        <div className="panel-header wrap">
          <div>
            <h3>Agenda · {selectedDateStr}</h3>
            <p className="panel-sub">
              {dayAchievements.length} achievements &amp; {dayEvents.length} campus events
            </p>
          </div>
          <button
            type="button"
            className="btn-obsidian"
            onClick={() => onAddOnDate(selectedDateStr)}
          >
            + Add on Date
          </button>
        </div>

        <div className="events-list">
          {dayEvents.map((ev) => (
            <div key={`${ev.day}-${ev.title}`} className="event-list-item">
              <div className="event-date-box">
                <span>{SHORT_MONTHS[ev.month]}</span>
                <strong>{ev.day}</strong>
              </div>
              <div className="event-list-info">
                <h4>{ev.title}</h4>
                <p>
                  {ev.category} · {ev.count} participants
                </p>
              </div>
            </div>
          ))}

          {dayAchievements.map((item) => (
            <div key={item.id} className="event-list-item">
              <div className="event-date-box">
                <span>{item.category.slice(0, 4)}</span>
                <strong>★</strong>
              </div>
              <div className="event-list-info">
                <h4>{item.title}</h4>
                <p>
                  {item.studentName} ({item.studentId}) · {item.status}
                </p>
              </div>
            </div>
          ))}

          {dayEvents.length === 0 && dayAchievements.length === 0 && (
            <p className="panel-sub">
              No achievements or campus events recorded on {selectedDateStr}. Use
              &ldquo;+ Add on Date&rdquo; to log one.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

export default FullCalendarView;
