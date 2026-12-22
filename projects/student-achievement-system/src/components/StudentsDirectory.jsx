import { useState } from 'react';
import Pagination from './Pagination.jsx';

const DEPARTMENTS = ['All', 'CSE', 'IT', 'ECE', 'AI & DS', 'MECH'];

function StudentsDirectory({ students, achievements, searchQuery, onQuickAddForStudent }) {
  const [selectedDept, setSelectedDept] = useState('All');
  const [localSearch, setLocalSearch] = useState('');
  const [sortBy, setSortBy] = useState('id-asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const combinedQuery = (localSearch || searchQuery).trim().toLowerCase();

  const filteredStudents = students
    .filter((student) => {
      const matchesDept =
        selectedDept === 'All' || student.department === selectedDept;
      const matchesQuery =
        !combinedQuery ||
        student.name.toLowerCase().includes(combinedQuery) ||
        student.id.toLowerCase().includes(combinedQuery) ||
        student.department.toLowerCase().includes(combinedQuery);
      return matchesDept && matchesQuery;
    })
    .map((student) => ({
      ...student,
      awardCount: achievements.filter(
        (a) => a.studentName.toLowerCase() === student.name.toLowerCase()
      ).length,
    }))
    .sort((a, b) => {
      if (sortBy === 'name-asc') return a.name.localeCompare(b.name);
      if (sortBy === 'name-desc') return b.name.localeCompare(a.name);
      if (sortBy === 'cgpa-desc') return Number(b.cgpa) - Number(a.cgpa);
      if (sortBy === 'awards-desc') return b.awardCount - a.awardCount;
      return a.id.localeCompare(b.id);
    });

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedStudents = filteredStudents.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  return (
    <section className="panel table-panel" aria-label="Students Directory">
      <div className="panel-header wrap">
        <div>
          <h3>Students Directory ({filteredStudents.length} of {students.length})</h3>
          <p className="panel-sub">
            Search, sort, and filter all enrolled students across 5 departments.
          </p>
        </div>

        <div className="filter-group" role="group" aria-label="Filter by department">
          {DEPARTMENTS.map((dept) => (
            <button
              key={dept}
              type="button"
              className={`filter-pill ${selectedDept === dept ? 'filter-pill-active' : ''}`}
              onClick={() => {
                setSelectedDept(dept);
                setCurrentPage(1);
              }}
            >
              {dept}
            </button>
          ))}
        </div>
      </div>

      <div className="search-filter-bar">
        <div className="search-box">
          <input
            type="search"
            value={localSearch}
            onChange={(e) => {
              setLocalSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search student name, ID (#STU1001), or department..."
            aria-label="Search students"
          />
        </div>

        <label className="select-pill">
          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setCurrentPage(1);
            }}
            aria-label="Sort students"
          >
            <option value="id-asc">Sort: Student ID</option>
            <option value="name-asc">Sort: Name (A–Z)</option>
            <option value="name-desc">Sort: Name (Z–A)</option>
            <option value="cgpa-desc">Sort: Highest CGPA</option>
            <option value="awards-desc">Sort: Most Awards</option>
          </select>
        </label>
      </div>

      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>Student ID</th>
              <th>Student Name</th>
              <th>Department</th>
              <th>Semester</th>
              <th>CGPA</th>
              <th>Awards</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {paginatedStudents.map((student) => (
              <tr key={student.id}>
                <td className="mono-cell">{student.id}</td>
                <td className="strong-cell">{student.name}</td>
                <td>{student.department}</td>
                <td>{student.semester}</td>
                <td>{student.cgpa}</td>
                <td>
                  <span className="count-chip">{student.awardCount}</span>
                </td>
                <td>
                  <span className={`status-pill ${student.status === 'Honor' ? 'status-featured' : 'status-verified'}`}>
                    {student.status}
                  </span>
                </td>
                <td>
                  <button
                    type="button"
                    className="btn-table-action"
                    onClick={() => onQuickAddForStudent(student.name)}
                  >
                    + Award
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pagination
        currentPage={safePage}
        totalItems={filteredStudents.length}
        pageSize={pageSize}
        onPageChange={setCurrentPage}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setCurrentPage(1);
        }}
      />
    </section>
  );
}

export default StudentsDirectory;
