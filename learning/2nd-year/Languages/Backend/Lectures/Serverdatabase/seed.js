require('dotenv').config();

const mongoose = require('mongoose');
const connectDatabase = require('./db');
const { Teacher, Student } = require('./models');

const teachers = [
    {
        name: 'Anita Sharma',
        email: 'anita.sharma@itm.edu',
        subject: 'Database Management Systems',
        department: 'Computer Science'
    },
    {
        name: 'Rahul Mehta',
        email: 'rahul.mehta@itm.edu',
        subject: 'Web Development',
        department: 'Information Technology'
    },
    {
        name: 'Priya Patel',
        email: 'priya.patel@itm.edu',
        subject: 'Java Programming',
        department: 'Computer Science'
    }
];

const students = [
    {
        name: 'Aarav Kumar',
        email: 'aarav.kumar@student.itm.edu',
        rollNumber: 'ITM001',
        course: 'BCA',
        semester: 3
    },
    {
        name: 'Diya Singh',
        email: 'diya.singh@student.itm.edu',
        rollNumber: 'ITM002',
        course: 'BCA',
        semester: 3
    },
    {
        name: 'Kabir Joshi',
        email: 'kabir.joshi@student.itm.edu',
        rollNumber: 'ITM003',
        course: 'BSc IT',
        semester: 2
    },
    {
        name: 'Meera Nair',
        email: 'meera.nair@student.itm.edu',
        rollNumber: 'ITM004',
        course: 'BSc IT',
        semester: 2
    }
];

async function seedDatabase() {
    await connectDatabase();

    await Promise.all(
        teachers.map((teacher) =>
            Teacher.updateOne({ email: teacher.email }, teacher, { upsert: true })
        )
    );
    await Promise.all(
        students.map((student) =>
            Student.updateOne({ rollNumber: student.rollNumber }, student, { upsert: true })
        )
    );

    console.log(`Seeded ${teachers.length} teachers and ${students.length} students`);
    await mongoose.disconnect();
}

seedDatabase().catch(async (error) => {
    console.error('Unable to seed database:', error.message);
    await mongoose.disconnect();
    process.exit(1);
});
