const CATEGORY_STYLES = {
  Academic: {
    badgeClass: 'badge-academic',
    icon: '🎓',
  },
  Technical: {
    badgeClass: 'badge-technical',
    icon: '💻',
  },
  Sports: {
    badgeClass: 'badge-sports',
    icon: '🏆',
  },
};

function AchievementCard({ achievement, onDelete }) {
  const { id, studentName, title, category } = achievement;
  const categoryMeta = CATEGORY_STYLES[category] || CATEGORY_STYLES.Academic;

  return (
    <article className="achievement-card">
      <div className="achievement-card-top">
        <span className={`category-badge ${categoryMeta.badgeClass}`}>
          <span aria-hidden="true">{categoryMeta.icon}</span>
          <span>{category}</span>
        </span>
        <button
          type="button"
          className="btn-delete"
          onClick={() => onDelete(id)}
          aria-label={`Delete achievement ${title} for ${studentName}`}
        >
          Delete
        </button>
      </div>

      <h3 className="achievement-title">{title}</h3>

      <div className="achievement-meta">
        <span className="meta-label">Student</span>
        <span className="student-name">{studentName}</span>
      </div>
    </article>
  );
}

export default AchievementCard;
