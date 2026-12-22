function EmptyState({ hasRecords, onAddClick, onResetFilters }) {
  if (hasRecords) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon" aria-hidden="true">
          🔍
        </div>
        <h3>No matching achievements found.</h3>
        <p>Try adjusting your search query or selecting a different category filter.</p>
        <button type="button" className="btn-secondary" onClick={onResetFilters}>
          Reset Filters
        </button>
      </div>
    );
  }

  return (
    <div className="empty-state">
      <div className="empty-state-icon" aria-hidden="true">
        🏅
      </div>
      <h3>No achievements available.</h3>
      <p>Start building your achievement record by adding your first achievement.</p>
      <button type="button" className="btn-primary" onClick={onAddClick}>
        + Add Achievement
      </button>
    </div>
  );
}

export default EmptyState;
