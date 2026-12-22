function DashboardStats({
  achievements,
  studentCount,
  selectedCategory,
  onSelectCategory,
}) {
  const totalCount = achievements.length;
  const academicCount = achievements.filter(
    (item) => item.category === 'Academic'
  ).length;
  const technicalCount = achievements.filter(
    (item) => item.category === 'Technical'
  ).length;
  const sportsCount = achievements.filter(
    (item) => item.category === 'Sports'
  ).length;

  const pct = (count) =>
    totalCount > 0 ? `${Math.round((count / totalCount) * 100)}%` : '0%';

  const stats = [
    {
      category: 'All',
      label: 'Total Achievements',
      value: totalCount,
      badge: `${studentCount} students`,
      caption: 'click to show all',
      isHero: true,
    },
    {
      category: 'Academic',
      label: 'Academic Honors',
      value: academicCount,
      badge: pct(academicCount),
      caption: 'of total records',
      isHero: false,
    },
    {
      category: 'Technical',
      label: 'Technical Awards',
      value: technicalCount,
      badge: pct(technicalCount),
      caption: 'of total records',
      isHero: false,
    },
    {
      category: 'Sports',
      label: 'Sports Medals',
      value: sportsCount,
      badge: pct(sportsCount),
      caption: 'of total records',
      isHero: false,
    },
  ];

  return (
    <section className="stats-grid" aria-label="Achievement Statistics">
      {stats.map((stat) => {
        const isActive = selectedCategory === stat.category;
        return (
          <button
            key={stat.label}
            type="button"
            className={`stat-card stat-card-btn ${stat.isHero ? 'stat-card-hero' : ''} ${
              isActive ? 'stat-card-active' : ''
            }`}
            onClick={() => onSelectCategory(stat.category)}
            aria-pressed={isActive}
          >
            <span className="stat-label">{stat.label}</span>
            <div className="stat-value">{stat.value.toLocaleString()}</div>
            <p className="stat-trend">
              <span className="trend-badge up">{stat.badge}</span>{' '}
              <span className="trend-caption">{stat.caption}</span>
            </p>
          </button>
        );
      })}
    </section>
  );
}

export default DashboardStats;
