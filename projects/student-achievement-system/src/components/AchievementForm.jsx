import { useState } from 'react';

const CATEGORIES = ['Academic', 'Technical', 'Sports'];

function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `ach-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function AchievementForm({
  onAddAchievement,
  onCancel,
  onValidationError,
  initialStudentName = '',
  initialDate = `${new Date().getDate()} ${new Date().toLocaleString('en-US', { month: 'short' })} ${new Date().getFullYear()}`,
}) {
  const [studentName, setStudentName] = useState(initialStudentName);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Academic');
  const [errors, setErrors] = useState({});

  const resetForm = () => {
    setStudentName('');
    setTitle('');
    setCategory('Academic');
    setErrors({});
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const trimmedName = studentName.trim();
    const trimmedTitle = title.trim();
    const validationErrors = {};

    if (!trimmedName) {
      validationErrors.studentName = 'Student name is required.';
    }
    if (!trimmedTitle) {
      validationErrors.title = 'Achievement title is required.';
    }
    if (!CATEGORIES.includes(category)) {
      validationErrors.category = 'Please select a valid category.';
    }

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      if (onValidationError) {
        onValidationError('Please fill in all required fields.');
      }
      return;
    }

    const dateParts = initialDate.split(' ');
    const parsedYear = Number(dateParts[2]) || 2026;
    const newAchievement = {
      id: generateId(),
      studentId: `#STU${Math.floor(1100 + Math.random() * 899)}`,
      studentName: trimmedName,
      department: 'CSE',
      title: trimmedTitle,
      category,
      month: dateParts[1] || 'Nov',
      year: parsedYear,
      date: initialDate,
      timestamp: Date.now(),
      status: 'Verified',
    };

    onAddAchievement(newAchievement);
    resetForm();
  };

  return (
    <form className="achievement-form" onSubmit={handleSubmit} noValidate>
      <div className="form-group">
        <label htmlFor="student-name">Student Name</label>
        <input
          id="student-name"
          type="text"
          value={studentName}
          onChange={(e) => {
            setStudentName(e.target.value);
            if (errors.studentName) {
              setErrors((prev) => ({ ...prev, studentName: '' }));
            }
          }}
          placeholder="e.g., Rahul Sharma"
          aria-invalid={Boolean(errors.studentName)}
          required
        />
        {errors.studentName && (
          <p className="field-error" role="alert">
            {errors.studentName}
          </p>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="achievement-title">Achievement Title</label>
        <input
          id="achievement-title"
          type="text"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (errors.title) {
              setErrors((prev) => ({ ...prev, title: '' }));
            }
          }}
          placeholder="e.g., First Prize in Coding Competition"
          aria-invalid={Boolean(errors.title)}
          required
        />
        {errors.title && (
          <p className="field-error" role="alert">
            {errors.title}
          </p>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="achievement-category">Achievement Category</label>
        <select
          id="achievement-category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-invalid={Boolean(errors.category)}
        >
          {CATEGORIES.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        {errors.category && (
          <p className="field-error" role="alert">
            {errors.category}
          </p>
        )}
      </div>

      <div className="form-actions">
        <button type="submit" className="btn-primary">
          Add Achievement
        </button>
        <button type="button" className="btn-secondary" onClick={resetForm}>
          Clear Form
        </button>
        {onCancel && (
          <button type="button" className="btn-ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

export default AchievementForm;
