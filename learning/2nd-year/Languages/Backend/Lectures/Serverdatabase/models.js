const mongoose = require('mongoose');

const teacherSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        subject: { type: String, required: true, trim: true },
        department: { type: String, required: true, trim: true }
    },
    { timestamps: true }
);

const studentSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        rollNumber: { type: String, required: true, unique: true, trim: true },
        course: { type: String, required: true, trim: true },
        semester: { type: Number, required: true, min: 1 }
    },
    { timestamps: true }
);

const Teacher = mongoose.model('Teacher', teacherSchema);
const Student = mongoose.model('Student', studentSchema);

module.exports = { Teacher, Student };
