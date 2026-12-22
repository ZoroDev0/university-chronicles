const FIRST_NAMES = [
  'Aarav', 'Ananya', 'Rohan', 'Priya', 'Vikram', 'Sneha', 'Aditya', 'Kavya',
  'Rahul', 'Ishita', 'Karan', 'Meera', 'Siddharth', 'Divya', 'Arjun', 'Neha',
  'Varun', 'Pooja', 'Nikhil', 'Riya', 'Harsh', 'Tanvi', 'Manav', 'Shruti',
  'Dev', 'Nandini', 'Yash', 'Sakshi', 'Pranav', 'Aditi', 'Kunal', 'Kritika',
  'Samarth', 'Bhavna', 'Tushar', 'Swati', 'Akash', 'Simran', 'Gaurav', 'Aishwarya',
  'Rajat', 'Pallavi', 'Deepak', 'Komal', 'Vivek', 'Sonal', 'Mayank', 'Garima',
  'Abhishek', 'Jyoti', 'Kartik', 'Mansi', 'Piyush', 'Nidhi', 'Saurabh', 'Rekha',
  'Tarun', 'Vanshika', 'Mohit', 'Kajal', 'Rishabh', 'Anjali', 'Shubham', 'Preeti',
  'Nitin', 'Muskan', 'Ayush', 'Lavanya', 'Chirag', 'Sanya', 'Ujjwal', 'Radhika',
  'Lakshya', 'Trisha', 'Dhruv'
];

const LAST_NAMES = [
  'Sharma', 'Verma', 'Patel', 'Nair', 'Gupta', 'Reddy', 'Singh', 'Joshi',
  'Mehta', 'Kulkarni', 'Iyer', 'Agarwal', 'Chauhan', 'Malhotra', 'Bhatia',
  'Desai', 'Kapoor', 'Tiwari', 'Mishra', 'Saxena', 'Rao', 'Chopra', 'Banerjee',
  'Bose', 'Jain'
];

const DEPARTMENTS = ['CSE', 'IT', 'ECE', 'AI & DS', 'MECH'];

const ACHIEVEMENT_TEMPLATES = {
  Academic: [
    'Dean’s List Honor Roll',
    'University Gold Medalist in Semester Exams',
    'Best Undergraduate Research Paper Award',
    'Merit Scholarship Recipient',
    '100% Attendance & Academic Excellence',
    'National Science Olympiad Rank Holder',
    'IEEE Student Paper Presentation Winner',
    'Top 1% Academic Scorer in Department',
  ],
  Technical: [
    'First Prize in Smart India Hackathon',
    'Google Solution Challenge Finalist',
    'Winner — National Coding Championship',
    'Open Source Contributor of the Year',
    'Best AI/ML Capstone Project Award',
    '1st Place in Robotics & IoT Expo',
    'ACM ICPC Regionalist Qualifier',
    'Cybersecurity CTF Champion',
  ],
  Sports: [
    'Inter-University Gold Medal in Athletics',
    'State-Level Badminton Singles Champion',
    'Captain — Inter-College Cricket Winners',
    'Gold Medal in 400m Track Sprint',
    'National Table Tennis Quarter-Finalist',
    'Best Player — Inter-Department Football Cup',
    'University Chess Tournament 1st Place',
    'Silver Medal in Inter-College Swimming',
  ],
};

const CATEGORIES = ['Academic', 'Technical', 'Sports'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const STATUSES = ['Verified', 'Verified', 'Verified', 'Featured', 'Pending'];

// Generate 75 unique students with realistic academic profiles
export const INITIAL_STUDENTS = FIRST_NAMES.map((firstName, index) => {
  const lastName = LAST_NAMES[index % LAST_NAMES.length];
  const department = DEPARTMENTS[index % DEPARTMENTS.length];
  const semester = (index % 6) + 3; // Semesters 3 to 8
  const cgpa = (7.6 + ((index * 17) % 23) / 10).toFixed(2);
  const studentId = `#STU${1001 + index}`;

  return {
    id: studentId,
    name: `${firstName} ${lastName}`,
    department,
    semester: `Sem ${semester}`,
    cgpa,
    email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${index + 1}@sams.edu`,
    status: index % 9 === 0 ? 'Honor' : 'Active',
  };
});

// Generate 75 initial achievement records spanning Jan 2025 through Nov 2026
export const INITIAL_ACHIEVEMENTS = INITIAL_STUDENTS.map((student, index) => {
  const category = CATEGORIES[index % CATEGORIES.length];
  const templates = ACHIEVEMENT_TEMPLATES[category];
  const title = templates[index % templates.length];

  // Spread ~45% in 2025 (Jan-Dec) and ~55% in 2026 (Jan-Nov 25)
  const is2025 = index % 2 === 1;
  const year = is2025 ? 2025 : 2026;
  const monthIndex = is2025 ? index % 12 : index % 11; // 2026 capped at Nov
  const maxDay = year === 2026 && monthIndex === 10 ? 25 : 28;
  const day = ((index * 5) % maxDay) + 1;
  const month = MONTHS[monthIndex];
  const timestamp = new Date(year, monthIndex, day).getTime();

  return {
    id: `ach-${1001 + index}`,
    studentId: student.id,
    studentName: student.name,
    department: student.department,
    title,
    category,
    month,
    year,
    date: `${day} ${month} ${year}`,
    timestamp,
    status: STATUSES[index % STATUSES.length],
  };
});

export const CALENDAR_EVENTS = [
  { day: 17, month: 10, title: 'Smart India Hackathon Prelims', category: 'Technical', count: 14 },
  { day: 18, month: 10, title: 'Annual Dean’s Honor Convocation', category: 'Academic', count: 22 },
  { day: 19, month: 10, title: 'Inter-University Athletics Meet', category: 'Sports', count: 18 },
  { day: 20, month: 10, title: 'AI & Robotics Project Showcase', category: 'Technical', count: 11 },
  { day: 21, month: 10, title: 'Department Merit Verification', category: 'Academic', count: 9 },
  { day: 24, month: 10, title: 'State Badminton Finals', category: 'Sports', count: 6 },
  { day: 25, month: 10, title: 'National Coding Sprint', category: 'Technical', count: 19 },
];
