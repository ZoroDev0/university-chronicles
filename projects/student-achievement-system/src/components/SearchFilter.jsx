const FILTER_OPTIONS = ['All', 'Academic', 'Technical', 'Sports'];
const YEAR_OPTIONS = ['All', '2026', '2025'];

function SearchFilter({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  selectedYear,
  onYearChange,
  sortBy,
  onSortChange,
  onOpenForm,
}) {
  return (
    <div className="search-filter-bar">
      <div className="search-box">
        <label htmlFor="main-search-input" className="sr-only">
          Search by student name, ID, or achievement title
        </label>
        <input
          id="main-search-input"
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search student, ID, title, or year..."
        />
      </div>

      <div className="filter-group" role="group" aria-label="Filter by category">
        {FILTER_OPTIONS.map((category) => (
          <button
            key={category}
            type="button"
            className={`filter-pill ${selectedCategory === category ? 'filter-pill-active' : ''}`}
            onClick={() => onCategoryChange(category)}
          >
            {category}
          </button>
        ))}
      </div>

      {onYearChange && (
        <label className="select-pill">
          <span className="sr-only">Filter by year</span>
          <select
            value={selectedYear}
            onChange={(e) => onYearChange(e.target.value)}
            aria-label="Filter by year"
          >
            {YEAR_OPTIONS.map((yr) => (
              <option key={yr} value={yr}>
                {yr === 'All' ? 'All Years (2025–2026)' : yr}
              </option>
            ))}
          </select>
        </label>
      )}

      {onSortChange && (
        <label className="select-pill">
          <span className="sr-only">Sort achievements</span>
          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
            aria-label="Sort achievements"
          >
            <option value="newest">Sort: Newest First</option>
            <option value="oldest">Sort: Oldest First</option>
            <option value="name-asc">Sort: Student (A–Z)</option>
            <option value="name-desc">Sort: Student (Z–A)</option>
            <option value="title-asc">Sort: Title (A–Z)</option>
            <option value="category">Sort: Category</option>
          </select>
        </label>
      )}

      <button type="button" className="btn-primary" onClick={onOpenForm}>
        + Add Achievement
      </button>
    </div>
  );
}

export default SearchFilter;
