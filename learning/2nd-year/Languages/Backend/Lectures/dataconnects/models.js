const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
    {
        username: { type: String, required: true, unique: true, trim: true, minlength: 3 },
        password: { type: String, required: true, minlength: 6, select: false }
    },
    { timestamps: true }
);

userSchema.pre('save', async function hashPassword(next) {
    if (!this.isModified('password')) {
        return next();
    }

    this.password = await bcrypt.hash(this.password, 12);
    next();
});

userSchema.methods.comparePassword = function comparePassword(password) {
    return bcrypt.compare(password, this.password);
};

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
const User = mongoose.model('User', userSchema);

module.exports = { Teacher, Student, User };
