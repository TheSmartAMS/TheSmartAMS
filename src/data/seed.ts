import type {
  User, Department, Faculty, Student, Subject, Book, BookIssue,
  Hostel, HostelAllocation, Bus, BusAssignment, Company, PlacementDrive,
  FeeRecord, Event, Club, LeaveRequest, Notification, ScanEvent, ScanDevice,
  AuditLog, Certificate, InventoryItem, MaintenanceRequest, TimetableSlot,
  Assignment, NewsArticle, Testimonial, SportsItem, ResearchItem, LibraryVisit,
} from '@/types';
import { secureToken } from '@/lib/crypto';

export const DEPARTMENTS: Department[] = [
  { code: 'CSE', name: 'CSE', fullName: 'Computer Science & Engineering', hod: 'Dr. R. Senthil Kumar', facultyCount: 52, studentCount: 480, programs: ['B.E. CSE', 'M.E. CSE', 'Ph.D.'], description: 'A premier department focusing on computing, algorithms, software engineering and emerging technologies.', established: 1998, vision: 'To be a globally recognized center of excellence in computer science education and research.', mission: 'Empower students with cutting-edge computing knowledge, ethical values and innovation-driven mindset.' },
  { code: 'IT', name: 'IT', fullName: 'Information Technology', hod: 'Dr. K. Lavanya', facultyCount: 38, studentCount: 360, programs: ['B.Tech IT', 'M.Tech IT'], description: 'Bridging the gap between business needs and technology solutions through innovative IT education.', established: 2001, vision: 'To produce industry-ready IT professionals with global competencies.', mission: 'Deliver quality education in information technology with emphasis on practical skills.' },
  { code: 'AIDS', name: 'AIDS', fullName: 'Artificial Intelligence & Data Science', hod: 'Dr. M. Priya', facultyCount: 28, studentCount: 240, programs: ['B.E. AIDS'], description: 'Pioneering department dedicated to AI, machine learning, and data-driven decision making.', established: 2020, vision: 'To lead the AI revolution through education, research and innovation.', mission: 'Cultivate AI professionals who transform data into intelligent solutions.' },
  { code: 'AIML', name: 'AIML', fullName: 'Artificial Intelligence & Machine Learning', hod: 'Dr. S. Arumugam', facultyCount: 26, studentCount: 220, programs: ['B.E. AIML'], description: 'Focused on the foundations and applications of machine intelligence and learning systems.', established: 2021, vision: 'To excel in AI & ML education and research for societal impact.', mission: 'Build competent engineers in AI and ML with strong fundamentals.' },
  { code: 'ECE', name: 'ECE', fullName: 'Electronics & Communication Engineering', hod: 'Dr. V. Krishnamurthy', facultyCount: 45, studentCount: 420, programs: ['B.E. ECE', 'M.E. ECE'], description: 'Driving innovation in electronics, communication systems and signal processing.', established: 1999, vision: 'To be a leader in electronics and communication education and research.', mission: 'Equip students with strong fundamentals and practical skills in ECE.' },
  { code: 'EEE', name: 'EEE', fullName: 'Electrical & Electronics Engineering', hod: 'Dr. P. Saravanan', facultyCount: 40, studentCount: 360, programs: ['B.E. EEE', 'M.E. PSE'], description: 'Powering the future through electrical systems, power electronics and renewable energy.', established: 1997, vision: 'Excellence in electrical engineering education and sustainable energy research.', mission: 'Develop engineers who solve real-world electrical and energy problems.' },
  { code: 'MECH', name: 'MECH', fullName: 'Mechanical Engineering', hod: 'Dr. B. Subramanian', facultyCount: 48, studentCount: 400, programs: ['B.E. MECH', 'M.E. Thermal'], description: 'Designing and building the machines that power industry and innovation.', established: 1996, vision: 'To be a hub of mechanical engineering innovation and excellence.', mission: 'Produce mechanical engineers with design thinking and manufacturing expertise.' },
  { code: 'CIVIL', name: 'CIVIL', fullName: 'Civil Engineering', hod: 'Dr. N. Dinesh', facultyCount: 42, studentCount: 320, programs: ['B.E. CIVIL', 'M.E. Structural'], description: 'Building the infrastructure of tomorrow with sustainable and smart engineering.', established: 1998, vision: 'Sustainable infrastructure development through civil engineering excellence.', mission: 'Train civil engineers to build safe, sustainable and smart infrastructure.' },
];

const SUBJECTS_DATA = [
  { code: 'MA501', name: 'Discrete Mathematics', credits: 4, sem: 1 },
  { code: 'CS501', name: 'Programming in C', credits: 4, sem: 1 },
  { code: 'CS502', name: 'Data Structures', credits: 4, sem: 2 },
  { code: 'CS503', name: 'Object Oriented Programming', credits: 3, sem: 2 },
  { code: 'CS601', name: 'Database Management Systems', credits: 4, sem: 3 },
  { code: 'CS602', name: 'Operating Systems', credits: 4, sem: 4 },
  { code: 'CS603', name: 'Computer Networks', credits: 4, sem: 5 },
  { code: 'CS701', name: 'Software Engineering', credits: 3, sem: 6 },
  { code: 'CS702', name: 'Web Technologies', credits: 4, sem: 6 },
  { code: 'CS703', name: 'Artificial Intelligence', credits: 4, sem: 7 },
  { code: 'CS801', name: 'Cloud Computing', credits: 3, sem: 7 },
  { code: 'CS802', name: 'Cyber Security', credits: 3, sem: 8 },
  { code: 'CS803', name: 'Machine Learning', credits: 4, sem: 7 },
  { code: 'CS804', name: 'Big Data Analytics', credits: 4, sem: 8 },
  { code: 'IT501', name: 'Web Programming', credits: 4, sem: 1 },
  { code: 'IT601', name: 'Data Warehousing & Mining', credits: 4, sem: 5 },
  { code: 'AI501', name: 'Foundations of AI', credits: 4, sem: 1 },
  { code: 'AI601', name: 'Deep Learning', credits: 4, sem: 5 },
  { code: 'EC501', name: 'Circuit Theory', credits: 4, sem: 1 },
  { code: 'EC601', name: 'Digital Signal Processing', credits: 4, sem: 5 },
  { code: 'EE501', name: 'Electrical Machines', credits: 4, sem: 2 },
  { code: 'ME501', name: 'Engineering Thermodynamics', credits: 4, sem: 2 },
  { code: 'CE501', name: 'Structural Analysis', credits: 4, sem: 3 },
];

export const SUBJECTS: Subject[] = SUBJECTS_DATA.map(s => {
  let dept = 'CSE';
  if (s.code.startsWith('IT')) dept = 'IT';
  else if (s.code.startsWith('AI') && s.code.startsWith('AI6')) dept = 'AIML';
  else if (s.code.startsWith('AI')) dept = 'AIDS';
  else if (s.code.startsWith('EC')) dept = 'ECE';
  else if (s.code.startsWith('EE')) dept = 'EEE';
  else if (s.code.startsWith('ME')) dept = 'MECH';
  else if (s.code.startsWith('CE')) dept = 'CIVIL';
  return { code: s.code, name: s.name, departmentCode: dept, semester: s.sem, credits: s.credits };
});

const FACULTY_NAMES = [
  'Dr. R. Senthil Kumar', 'Dr. K. Lavanya', 'Prof. A. Venkatesh', 'Dr. S. Bhuvana',
  'Prof. M. Rajesh', 'Dr. P. Kavitha', 'Dr. V. Anand', 'Prof. T. Suresh',
  'Dr. N. Gayathri', 'Prof. R. Mahesh', 'Dr. C. Deepika', 'Prof. K. Senthil',
  'Dr. L. Suresh', 'Prof. S. Priya', 'Dr. G. Anitha', 'Prof. J. Karthik',
  'Dr. R. Vijay', 'Prof. B. Suganya', 'Dr. M. Dinesh', 'Prof. H. Arumugam',
  'Dr. S. Kumaresan', 'Prof. P. Janaki', 'Dr. D. Rajkumar', 'Prof. V. Mohan',
  'Dr. K. Ezhilarasi', 'Prof. S. Surya', 'Dr. T. Srinivasan', 'Prof. R. Prabhu',
  'Dr. N. Meena', 'Prof. C. Venkat',
];

export const FACULTY: Faculty[] = FACULTY_NAMES.map((name, i) => {
  const dept = DEPARTMENTS[i % DEPARTMENTS.length].code;
  const designations = ['Professor', 'Associate Professor', 'Assistant Professor', 'Assistant Professor', 'Lecturer'];
  const quals = ['Ph.D.', 'Ph.D.', 'Ph.D.', 'M.E.', 'M.Tech.'];
  const specs = ['Machine Learning', 'Cloud Computing', 'Data Science', 'IoT', 'Cyber Security', 'Software Engineering', 'Networks', 'Database Systems'];
  return {
    id: `FAC${String(i + 1).padStart(3, '0')}`,
    name,
    departmentCode: dept,
    designation: designations[i % designations.length],
    email: `faculty${String(i + 1).padStart(3, '0')}@smartams.edu.in`,
    phone: `+9198${String(10000000 + i * 137).slice(0, 8)}`,
    experience: 3 + (i % 22),
    qualification: quals[i % quals.length],
    specialization: specs[i % specs.length],
    subjects: [SUBJECTS_DATA[i % SUBJECTS_DATA.length].code, SUBJECTS_DATA[(i + 3) % SUBJECTS_DATA.length].code],
    joinDate: `${2010 + (i % 14)}-0${(i % 9) + 1}-15`,
  };
});

const FIRST_NAMES = ['Arjun', 'Karthik', 'Vignesh', 'Dinesh', 'Praveen', 'Suriya', 'Vishnu', 'Harish', 'Manoj', 'Rahul', 'Arun', 'Kishore', 'Sanjay', 'Gokul', 'Ashwin', 'Barath', 'Ragul', 'Sakthi', 'Naveen', 'Pranav', 'Anu', 'Divya', 'Kavya', 'Priya', 'Sneha', 'Aishwarya', 'Lakshmi', 'Bhavana', 'Harini', 'Janani', 'Madhumitha', 'Nisha', 'Pooja', 'Riya', 'Swetha', 'Tanvi', 'Vaishnavi', 'Yamuna', 'Zara', 'Abirami', 'Deepa', 'Keerthana', 'Meena', 'Nithya', 'Oviya', 'Preethi', 'Ramya', 'Saranya', 'Thara', 'Uma', 'Aditya', 'Balaji', 'Chandru', 'Deva', 'Easwar', 'Faisal', 'Giri', 'Hari', 'Irfan', 'Jeeva', 'Kamal', 'Logesh', 'Mani', 'Naresh', 'Omar', 'Prabu', 'Qasim', 'Ramesh', 'Sathish', 'Thamizh', 'Udhay', 'Vimal', 'Wasim', 'Yogi', 'Aarthi', 'Brindha', 'Chitra', 'Deepika', 'Eshwari', 'Fathima', 'Gomathi', 'Hema', 'Indhu', 'Jeya', 'Karthika', 'Latha', 'Malathi', 'Nandhini', 'Ooha', 'Pavithra', 'Radha', 'Shalini', 'Thilaga', 'Usha', 'Vani', 'Yogitha', 'Akhil', 'Bala', 'Chinna', 'Dhanush'];
const LAST_NAMES = ['Kumar', 'Raj', 'Sharma', 'Reddy', 'Nair', 'Pillai', 'Iyer', 'Menon', 'Naidu', 'Gupta', 'Singh', 'Verma', 'Rao', 'Murthy', 'Subramaniam', 'Krishnan', 'Ramachandran', 'Venkatesan', 'Lakshmanan', 'Chandran', 'Padmanabhan', 'Anantharaman', 'Srinivasan', 'Ramanathan', 'Ganesan'];

function randomFrom<T>(arr: T[], seed: number): T {
  return arr[seed % arr.length];
}

function generateGrade(total: number): string {
  if (total >= 90) return 'O';
  if (total >= 80) return 'A+';
  if (total >= 70) return 'A';
  if (total >= 60) return 'B+';
  if (total >= 50) return 'B';
  return 'U';
}

function generateSemesterResults(student: { departmentCode: string; cgpa: number; arrearCount: number }): any[] {
  const results = [];
  const deptSubjects = SUBJECTS.filter(s => s.departmentCode === student.departmentCode || s.departmentCode === 'CSE').slice(0, 6);
  for (let sem = 1; sem <= 8; sem++) {
    const subjects = deptSubjects.map((subj, si) => {
      const internal = 15 + (student.cgpa * 3) + ((si + sem) % 10);
      const external = 30 + (student.cgpa * 5) + ((si * sem) % 15);
      const total = Math.min(100, Math.round(internal + external));
      const hasArrear = student.arrearCount > 0 && sem >= 6 && si === 2;
      const result = hasArrear ? 'FAIL' : 'PASS';
      return { code: subj.code, name: subj.name, credits: subj.credits, internal: Math.round(internal), external: Math.round(external), total, grade: result === 'FAIL' ? 'U' : generateGrade(total), result };
    });
    const credits = subjects.reduce((a, b) => a + b.credits, 0);
    const gpa = student.cgpa + (((sem * 7) % 5) - 2) * 0.1;
    results.push({ semester: sem, subjects, gpa: Math.max(5, Math.min(10, parseFloat(gpa.toFixed(2)))), credits, result: subjects.some(s => s.result === 'FAIL') ? 'FAIL' : 'PASS' });
  }
  return results;
}

export function generateStudents(): Student[] {
  const students: Student[] = [];
  const deptCodes = DEPARTMENTS.map(d => d.code);
  let studentNum = 1;
  const colors = ['#3366ff', '#1e3152', '#d29613', '#15803d', '#b91c1c', '#5a8cff', '#f59e0b', '#8d5710', '#345081', '#1735e1'];

  for (const dept of deptCodes) {
    const perDept = dept === 'CSE' ? 16 : 13;
    for (let i = 0; i < perDept; i++) {
      const idx = studentNum - 1;
      const firstName = randomFrom(FIRST_NAMES, idx);
      const lastName = randomFrom(LAST_NAMES, idx * 7 + 3);
      const name = `${firstName} ${lastName}`;
      const admissionYear = 2023 + (idx % 3); // 2023, 2024, 2025
      const yearLevel = 2026 - admissionYear;
      const regNo = `TSAMS${String(admissionYear).slice(2)}${dept}${String(i + 1).padStart(3, '0')}`;
      const cgpa = parseFloat((6.5 + ((idx * 13) % 35) / 10).toFixed(2));
      const attendance = 65 + ((idx * 17) % 35);
      const arrearCount = idx % 7 === 0 ? 1 + (idx % 3) : 0;
      const gender = idx % 2 === 0 ? 'Male' : 'Female';
      const isHostel = idx % 3 === 0;
      const isBus = idx % 4 === 0;
      const placed = idx % 5 === 0 && yearLevel >= 3;
      const photoColor = colors[idx % colors.length];
      const deptName = DEPARTMENTS.find(d => d.code === dept)!.fullName;
      const batch = `${admissionYear}-${admissionYear + 4}`;

      const semester = Math.min(8, yearLevel * 2 - 1 + (idx % 2));
      const skillsPool = ['Python', 'Java', 'React', 'Node.js', 'SQL', 'MongoDB', 'AWS', 'Docker', 'Machine Learning', 'TensorFlow', 'C++', 'JavaScript', 'Git', 'REST APIs', 'Kubernetes'];
      const skills = skillsPool.filter((_, si) => (idx + si) % 3 === 0).slice(0, 5);

      const certPool = [
        { name: 'AWS Certified Solutions Architect', issuer: 'Amazon Web Services', date: '2024-03-15' },
        { name: 'Google Data Analytics Professional', issuer: 'Google', date: '2024-06-20' },
        { name: 'Meta Frontend Developer', issuer: 'Meta', date: '2024-09-10' },
        { name: 'Microsoft Azure AI Fundamentals', issuer: 'Microsoft', date: '2025-01-05' },
        { name: 'NPTEL Data Science', issuer: 'NPTEL', date: '2024-11-30' },
        { name: 'Cisco CCNA', issuer: 'Cisco', date: '2025-02-14' },
      ];
      const certifications = certPool.filter((_, ci) => (idx + ci) % 2 === 0).slice(0, 3 + (idx % 4));

      const projects = [
        { title: 'Smart Campus Attendance System', description: 'QR-based attendance using computer vision', duration: '3 months' },
        { title: 'AI-Powered Chatbot', description: 'NLP-based student query resolution bot', duration: '4 months' },
        { title: 'E-Commerce Platform', description: 'Full-stack MERN shopping application', duration: '2 months' },
        { title: 'IoT Weather Station', description: 'Real-time weather monitoring with sensors', duration: '3 months' },
      ].filter((_, pi) => (idx + pi) % 2 === 0).slice(0, 2 + (idx % 3));

      const internships = [
        { company: 'InnovateX Technologies', role: 'Software Engineer Intern', duration: '3 months', stipend: '₹15,000' },
        { company: 'DataSphere Labs', role: 'Data Science Intern', duration: '2 months', stipend: '₹12,000' },
        { company: 'CloudNet Solutions', role: 'DevOps Intern', duration: '4 months', stipend: '₹20,000' },
      ].filter((_, ii) => (idx + ii) % 3 === 0).slice(0, 1 + (idx % 2));

      const achievements = [
        { title: 'National Hackathon Winner', date: '2025-03-12', description: '1st prize at Smart India Hackathon' },
        { title: 'Symposium Winner', date: '2024-09-22', description: 'Best Paper Presentation at TechnoFest' },
        { title: 'Coding Competition', date: '2024-11-15', description: 'Top 10 at National Coding Championship' },
        { title: 'Sports Meet', date: '2025-02-10', description: 'Gold medal in inter-college cricket' },
        { title: 'Research Publication', date: '2025-06-30', description: 'Published paper in IEEE conference' },
      ].filter((_, ai) => (idx + ai) % 2 === 0).slice(0, 2 + (idx % 3));

      students.push({
        id: `STU${String(studentNum).padStart(4, '0')}`,
        registerNo: regNo,
        name,
        departmentCode: dept,
        departmentName: deptName,
        batch,
        admissionYear,
        year: yearLevel,
        semester,
        section: idx % 2 === 0 ? 'A' : 'B',
        cgpa,
        attendance,
        arrearCount,
        status: 'active',
        email: `${regNo.toLowerCase()}@smartams.edu.in`,
        phone: `+9197${String(40000000 + idx * 211).slice(0, 8)}`,
        bloodGroup: ['A+', 'B+', 'O+', 'AB+', 'A-', 'O-'][idx % 6],
        gender,
        dob: `${2000 + (idx % 6)}-0${(idx % 9) + 1}-${10 + (idx % 18)}`,
        address: `${idx + 1}, ${['Gandhi Road', 'Anna Salai', 'MG Road', 'Nehru Street', 'Patel Road'][idx % 5]}, Salem, Tamil Nadu`,
        parentName: `${['R. Kumar', 'S. Rajan', 'M. Lakshmi', 'P. Suresh', 'K. Geetha'][idx % 5]}`,
        parentPhone: `+9198${String(50000000 + idx * 343).slice(0, 8)}`,
        guardianRelation: idx % 2 === 0 ? 'Father' : 'Mother',
        photoColor,
        placementStatus: placed ? 'placed' : (yearLevel >= 3 ? 'in_process' : 'not_placed'),
        placementCompany: placed ? ['InnovateX Technologies', 'DataSphere Labs', 'CloudNet Solutions', 'TechVerse', 'Quantum Systems'][idx % 5] : undefined,
        placementPackage: placed ? ['₹8.5 LPA', '₹6.2 LPA', '₹12 LPA', '₹5.5 LPA', '₹9.8 LPA'][idx % 5] : undefined,
        tenthMarks: 65 + (idx % 35),
        twelfthMarks: 60 + (idx % 40),
        diplomaMarks: idx % 3 === 0 ? 70 + (idx % 30) : undefined,
        skills,
        certifications,
        projects,
        internships,
        achievements,
        semesterResults: generateSemesterResults({ departmentCode: dept, cgpa, arrearCount }),
        hostelBlock: isHostel ? (gender === 'Male' ? `Block-${['A', 'B', 'C'][idx % 3]}` : `Block-${['G1', 'G2'][idx % 2]}`) : undefined,
        hostelRoom: isHostel ? `${100 + (idx % 200)}` : undefined,
        busNo: isBus ? `BUS-${String(idx % 8 + 1).padStart(2, '0')}` : undefined,
        busRoute: isBus ? ['Salem → College', 'Erode → College', 'Coimbatore → College', 'Dharmapuri → College', 'Namakkal → College'][idx % 5] : undefined,
        busStop: isBus ? ['Main Bus Stand', 'Railway Station', 'Five Roads', 'New Bus Stand', 'Lakshmi Nagar'][idx % 5] : undefined,
        cardToken: secureToken(regNo),
        cardActive: true,
        readinessScore: {
          academics: Math.round(cgpa * 3),
          technical: 10 + (idx % 10),
          aptitude: 8 + (idx % 7),
          communication: 8 + (idx % 7),
          projects: projects.length * 2,
          internships: internships.length * 2,
          training: 2 + (idx % 4),
        },
      });
      studentNum++;
    }
  }
  return students;
}

export const DEMO_USERS: User[] = [
  { id: 'U1', username: 'admin', password: 'admin123', role: 'admin', name: 'Rajesh Kumar', email: 'admin@smartams.edu.in', phone: '+919876543210', avatarColor: '#1e3152' },
  { id: 'U2', username: 'principal', password: 'principal123', role: 'principal', name: 'Dr. S. Murugesan', email: 'principal@smartams.edu.in', phone: '+919876543211', avatarColor: '#1e3152' },
  { id: 'U3', username: 'chairman', password: 'chairman123', role: 'chairman', name: 'Dr. V. Ramanathan', email: 'chairman@smartams.edu.in', phone: '+919876543212', avatarColor: '#1e3152' },
  { id: 'U4', username: 'hr001', password: 'hr123', role: 'hr_placement', name: 'Dr. K. Priya', email: 'hr@smartams.edu.in', phone: '+919876543213', avatarColor: '#1735e1', departmentCode: 'CSE' },
  { id: 'U5', username: 'faculty001', password: 'faculty123', role: 'faculty', name: 'Dr. R. Senthil Kumar', email: 'faculty001@smartams.edu.in', phone: '+919876543214', avatarColor: '#3366ff', departmentCode: 'CSE' },
  { id: 'U6', username: 'student001', passwordHash: 'f86cc6a596c2ab7f16a11a5e420bde4c87c27e84649d5e16307e2b90f02d96e9', role: 'student', name: 'Arjun Kumar', email: 'TSAMS23CSE001@smartams.edu.in', phone: '+919876543215', avatarColor: '#3366ff', linkedStudentRegNo: 'TSAMS23CSE001' },
  { id: 'U7', username: 'parent001', password: 'parent123', role: 'parent', name: 'Demo Parent', email: 'parent001@smartams.edu.in', phone: '+919876543216', avatarColor: '#d29613', linkedStudentRegNo: 'TSAMS23CSE001' },
  { id: 'U8', username: 'library001', password: 'library123', role: 'librarian', name: 'S. Bhuvana', email: 'library@smartams.edu.in', phone: '+919876543217', avatarColor: '#15803d' },
  { id: 'U9', username: 'warden001', password: 'warden123', role: 'hostel_warden', name: 'Prof. M. Rajesh', email: 'warden@smartams.edu.in', phone: '+919876543218', avatarColor: '#b91c1c' },
  { id: 'U10', username: 'transport001', password: 'transport123', role: 'transport_manager', name: 'T. Suresh', email: 'transport@smartams.edu.in', phone: '+919876543219', avatarColor: '#5a8cff' },
];

export function ensureArjun(students: Student[]): Student {
  const arjun = students.find(s => s.registerNo === 'TSAMS23CSE001');
  if (arjun) {
    arjun.name = 'Arjun Kumar';
    arjun.cgpa = 8.42;
    arjun.attendance = 87;
    arjun.arrearCount = 0;
    arjun.placementStatus = 'placed';
    arjun.placementCompany = 'InnovateX Technologies';
    arjun.placementPackage = '₹8.5 LPA';
    arjun.year = 4;
    arjun.semester = 7;
    arjun.section = 'A';
    arjun.tenthMarks = 92;
    arjun.twelfthMarks = 89;
    arjun.skills = ['Python', 'Java', 'React', 'Node.js', 'AWS', 'Machine Learning'];
    arjun.certifications = [
      { name: 'AWS Certified Solutions Architect', issuer: 'Amazon Web Services', date: '2024-03-15' },
      { name: 'Google Data Analytics Professional', issuer: 'Google', date: '2024-06-20' },
      { name: 'Meta Frontend Developer', issuer: 'Meta', date: '2024-09-10' },
      { name: 'Microsoft Azure AI Fundamentals', issuer: 'Microsoft', date: '2025-01-05' },
      { name: 'NPTEL Data Science', issuer: 'NPTEL', date: '2024-11-30' },
      { name: 'Cisco CCNA', issuer: 'Cisco', date: '2025-02-14' },
    ];
    arjun.projects = [
      { title: 'Smart Campus Attendance System', description: 'QR-based attendance using computer vision and real-time sync', duration: '3 months' },
      { title: 'AI-Powered Chatbot for Student Queries', description: 'NLP-based chatbot handling 500+ student queries daily', duration: '4 months' },
      { title: 'E-Commerce Platform', description: 'Full-stack MERN shopping application with payment integration', duration: '2 months' },
      { title: 'IoT Weather Monitoring Station', description: 'Real-time weather monitoring with sensor network dashboard', duration: '3 months' },
    ];
    arjun.internships = [
      { company: 'InnovateX Technologies', role: 'Software Engineer Intern', duration: '3 months', stipend: '₹15,000' },
      { company: 'DataSphere Labs', role: 'Data Science Intern', duration: '2 months', stipend: '₹12,000' },
    ];
    arjun.achievements = [
      { title: 'National Hackathon Winner', date: '2025-03-12', description: '1st prize at Smart India Hackathon 2025' },
      { title: 'Symposium Winner', date: '2024-09-22', description: 'Best Paper Presentation at TechnoFest 2024' },
      { title: 'Coding Competition', date: '2024-11-15', description: 'Top 10 at National Coding Championship' },
      { title: 'Sports Meet', date: '2025-02-10', description: 'Gold medal in inter-college cricket tournament' },
      { title: 'Research Publication', date: '2025-06-30', description: 'Published paper in IEEE International Conference' },
    ];
    arjun.readinessScore = { academics: 25, technical: 18, aptitude: 13, communication: 12, projects: 8, internships: 4, training: 4 };
    arjun.hostelBlock = 'Block-A';
    arjun.hostelRoom = '101';
    arjun.busNo = 'BUS-07';
    arjun.busRoute = 'Salem → College';
    arjun.busStop = 'Main Bus Stand';
    arjun.gender = 'Male';
    arjun.bloodGroup = 'O+';
    arjun.dob = '2002-05-15';
    arjun.parentName = 'R. Kumar';
    arjun.parentPhone = '+919876543216';
    arjun.guardianRelation = 'Father';
    arjun.address = '15, Gandhi Road, Salem, Tamil Nadu 636001';
  }
  return arjun || students[0];
}

export const BOOKS: Book[] = [
  { id: 'BK001', title: 'Introduction to Algorithms', author: 'Cormen, Leiserson, Rivest, Stein', isbn: '978-0262033848', category: 'Computer Science', copies: 12, available: 7, shelf: 'A-01' },
  { id: 'BK002', title: 'Operating System Concepts', author: 'Silberschatz, Galvin, Gagne', isbn: '978-1118063330', category: 'Computer Science', copies: 10, available: 4, shelf: 'A-02' },
  { id: 'BK003', title: 'Database System Concepts', author: 'Silberschatz, Korth, Sudarshan', isbn: '978-0073523323', category: 'Computer Science', copies: 8, available: 3, shelf: 'A-03' },
  { id: 'BK004', title: 'Computer Networks', author: 'Andrew S. Tanenbaum', isbn: '978-0132126953', category: 'Computer Science', copies: 10, available: 6, shelf: 'A-04' },
  { id: 'BK005', title: 'Artificial Intelligence: A Modern Approach', author: 'Russell, Norvig', isbn: '978-0136042594', category: 'AI', copies: 6, available: 2, shelf: 'B-01' },
  { id: 'BK006', title: 'Deep Learning', author: 'Ian Goodfellow, Yoshua Bengio', isbn: '978-0262035613', category: 'AI', copies: 5, available: 1, shelf: 'B-02' },
  { id: 'BK007', title: 'Pattern Recognition and ML', author: 'Christopher Bishop', isbn: '978-0387310732', category: 'AI', copies: 4, available: 2, shelf: 'B-03' },
  { id: 'BK008', title: 'Data Structures and Algorithms', author: 'Mark Allen Weiss', isbn: '978-0321370115', category: 'Computer Science', copies: 10, available: 5, shelf: 'A-05' },
  { id: 'BK009', title: 'Signals and Systems', author: 'Oppenheim, Willsky', isbn: '978-0138147570', category: 'Electronics', copies: 8, available: 4, shelf: 'C-01' },
  { id: 'BK010', title: 'Digital Design', author: 'M. Morris Mano', isbn: '978-0132774208', category: 'Electronics', copies: 6, available: 3, shelf: 'C-02' },
  { id: 'BK011', title: 'Electric Machinery Fundamentals', author: 'Stephen J. Chapman', isbn: '978-0073529547', category: 'Electrical', copies: 7, available: 4, shelf: 'D-01' },
  { id: 'BK012', title: 'Engineering Thermodynamics', author: 'P.K. Nag', isbn: '978-0071327639', category: 'Mechanical', copies: 8, available: 5, shelf: 'E-01' },
  { id: 'BK013', title: 'Strength of Materials', author: 'R.K. Bansal', isbn: '978-8174092217', category: 'Civil', copies: 6, available: 3, shelf: 'F-01' },
  { id: 'BK014', title: 'Reinforcement Learning', author: 'Sutton, Barto', isbn: '978-0262193986', category: 'AI', copies: 4, available: 2, shelf: 'B-04' },
  { id: 'BK015', title: 'Clean Code', author: 'Robert C. Martin', isbn: '978-0132350884', category: 'Software Engineering', copies: 8, available: 3, shelf: 'A-06' },
  { id: 'BK016', title: 'Design Patterns', author: 'Gamma, Helm, Johnson, Vlissides', isbn: '978-0201633610', category: 'Software Engineering', copies: 6, available: 4, shelf: 'A-07' },
  { id: 'BK017', title: 'The Pragmatic Programmer', author: 'Hunt, Thomas', isbn: '978-0201616224', category: 'Software Engineering', copies: 5, available: 2, shelf: 'A-08' },
  { id: 'BK018', title: 'Structure and Interpretation of Computer Programs', author: 'Abelson, Sussman', isbn: '978-0262510875', category: 'Computer Science', copies: 4, available: 3, shelf: 'A-09' },
  { id: 'BK019', title: 'Compilers: Principles, Techniques, and Tools', author: 'Aho, Lam, Sethi, Ullman', isbn: '978-0321486813', category: 'Computer Science', copies: 5, available: 2, shelf: 'A-10' },
  { id: 'BK020', title: 'Computer Organization and Design', author: 'Patterson, Hennessy', isbn: '978-0124077263', category: 'Computer Science', copies: 7, available: 4, shelf: 'A-11' },
  { id: 'BK021', title: 'Information Theory and Reliable Communication', author: 'Robert G. Gallager', isbn: '978-0471290313', category: 'Electronics', copies: 3, available: 2, shelf: 'C-03' },
  { id: 'BK022', title: 'Fluid Mechanics', author: 'Frank M. White', isbn: '978-0073529349', category: 'Mechanical', copies: 6, available: 3, shelf: 'E-02' },
  { id: 'BK023', title: 'Concrete Technology', author: 'M.S. Shetty', isbn: '978-8121900034', category: 'Civil', copies: 5, available: 3, shelf: 'F-02' },
  { id: 'BK024', title: 'Power Electronics', author: 'P.S. Bimbhra', isbn: '978-8174092828', category: 'Electrical', copies: 5, available: 2, shelf: 'D-02' },
  { id: 'BK025', title: 'Wireless Communications', author: 'Andrea Goldsmith', isbn: '978-0521112638', category: 'Electronics', copies: 4, available: 2, shelf: 'C-04' },
  { id: 'BK026', title: 'Machine Learning Yearning', author: 'Andrew Ng', isbn: '978-1708801234', category: 'AI', copies: 5, available: 1, shelf: 'B-05' },
  { id: 'BK027', title: 'Python for Data Analysis', author: 'Wes McKinney', isbn: '978-1491957660', category: 'Data Science', copies: 8, available: 3, shelf: 'B-06' },
  { id: 'BK028', title: 'Hands-On ML with Scikit-Learn, Keras, and TensorFlow', author: 'Aurélien Géron', isbn: '978-1492032649', category: 'AI', copies: 6, available: 2, shelf: 'B-07' },
  { id: 'BK029', title: 'Engineering Mathematics', author: 'B.S. Grewal', isbn: '978-8174092231', category: 'Mathematics', copies: 10, available: 5, shelf: 'G-01' },
  { id: 'BK030', title: 'Discrete Mathematics and Its Applications', author: 'Kenneth H. Rosen', isbn: '978-0073383095', category: 'Mathematics', copies: 8, available: 4, shelf: 'G-02' },
];

export const COMPANIES: Company[] = [
  { id: 'C1', name: 'InnovateX Technologies', industry: 'Software', logoColor: '#3366ff', packageRange: '₹6-12 LPA', visitedDate: '2026-02-15' },
  { id: 'C2', name: 'DataSphere Labs', industry: 'Data Science', logoColor: '#15803d', packageRange: '₹5-10 LPA', visitedDate: '2026-01-20' },
  { id: 'C3', name: 'CloudNet Solutions', industry: 'Cloud Services', logoColor: '#5a8cff', packageRange: '₹7-15 LPA', visitedDate: '2026-03-10' },
  { id: 'C4', name: 'TechVerse Inc', industry: 'IT Services', logoColor: '#d29613', packageRange: '₹4-8 LPA', visitedDate: '2026-02-28' },
  { id: 'C5', name: 'Quantum Systems', industry: 'Cybersecurity', logoColor: '#1e3152', packageRange: '₹8-16 LPA' },
  { id: 'C6', name: 'ByteForge Technologies', industry: 'Product Engineering', logoColor: '#b91c1c', packageRange: '₹6-14 LPA' },
  { id: 'C7', name: 'NeuralWorks AI', industry: 'Artificial Intelligence', logoColor: '#1735e1', packageRange: '₹10-20 LPA' },
  { id: 'C8', name: 'FinTech Solutions', industry: 'Financial Technology', logoColor: '#f59e0b', packageRange: '₹6-12 LPA' },
  { id: 'C9', name: 'GreenEnergy Corp', industry: 'Clean Energy', logoColor: '#16a34a', packageRange: '₹5-9 LPA' },
  { id: 'C10', name: 'RoboTech Industries', industry: 'Robotics & Automation', logoColor: '#8d5710', packageRange: '₹7-13 LPA' },
];

export const PLACEMENT_DRIVES: PlacementDrive[] = [
  {
    id: 'PD1', company: 'InnovateX Technologies', logoColor: '#3366ff', jobRole: 'Software Engineer Trainee',
    description: 'Join our engineering team to build scalable cloud applications using modern frameworks.', location: 'Bengaluru', package: '₹8.5 LPA', stipend: '₹25,000/month',
    minCgpa: 7.0, maxArrears: 0, minTenth: 60, minTwelfth: 60, eligibleDepts: ['CSE', 'IT', 'AIDS', 'AIML'], batch: '2023-2027',
    skills: ['Java', 'Python', 'React', 'SQL'], deadline: '2026-08-20', driveDate: '2026-08-25', time: '09:00 AM', venue: 'Placement Hall-1', vacancies: 30,
    process: ['Aptitude Test', 'Coding Round', 'Technical Interview', 'HR Interview'], hrContact: 'Dr. K. Priya (hr@smartams.edu.in)', status: 'published',
    eligibleStudents: [], notEligibleStudents: [], applicants: [],
  },
  {
    id: 'PD2', company: 'DataSphere Labs', logoColor: '#15803d', jobRole: 'Data Science Analyst',
    description: 'Work on real-world data problems, building ML models and analytics pipelines.', location: 'Chennai', package: '₹6.2 LPA', stipend: '₹20,000/month',
    minCgpa: 7.5, maxArrears: 0, minTenth: 65, minTwelfth: 65, eligibleDepts: ['CSE', 'IT', 'AIDS', 'AIML'], batch: '2023-2027',
    skills: ['Python', 'Machine Learning', 'SQL', 'Statistics'], deadline: '2026-08-18', driveDate: '2026-08-22', time: '10:00 AM', venue: 'Placement Hall-2', vacancies: 20,
    process: ['Aptitude Test', 'Technical Test', 'Case Study', 'HR Interview'], hrContact: 'Dr. K. Priya', status: 'published',
    eligibleStudents: [], notEligibleStudents: [], applicants: [],
  },
  {
    id: 'PD3', company: 'CloudNet Solutions', logoColor: '#5a8cff', jobRole: 'Cloud DevOps Engineer',
    description: 'Design and manage cloud infrastructure, CI/CD pipelines and containerized deployments.', location: 'Hyderabad', package: '₹12 LPA',
    minCgpa: 8.0, maxArrears: 0, minTenth: 70, minTwelfth: 70, eligibleDepts: ['CSE', 'IT'], batch: '2023-2027',
    skills: ['AWS', 'Docker', 'Kubernetes', 'Linux'], deadline: '2026-09-01', driveDate: '2026-09-05', time: '09:30 AM', venue: 'Placement Hall-1', vacancies: 15,
    process: ['Online Assessment', 'Technical Interview', 'System Design', 'HR Interview'], hrContact: 'Dr. K. Priya', status: 'published',
    eligibleStudents: [], notEligibleStudents: [], applicants: [],
  },
  {
    id: 'PD4', company: 'TechVerse Inc', logoColor: '#d29613', jobRole: 'Full Stack Developer',
    description: 'Build end-to-end web applications using MERN stack with modern UI/UX standards.', location: 'Pune', package: '₹5.5 LPA',
    minCgpa: 6.5, maxArrears: 1, minTenth: 55, minTwelfth: 55, eligibleDepts: ['CSE', 'IT', 'AIDS', 'AIML', 'ECE'], batch: '2023-2027',
    skills: ['React', 'Node.js', 'MongoDB', 'JavaScript'], deadline: '2026-08-30', driveDate: '2026-09-03', time: '11:00 AM', venue: 'Seminar Hall', vacancies: 25,
    process: ['Coding Test', 'Technical Interview', 'HR Interview'], hrContact: 'Dr. K. Priya', status: 'published',
    eligibleStudents: [], notEligibleStudents: [], applicants: [],
  },
  {
    id: 'PD5', company: 'NeuralWorks AI', logoColor: '#1735e1', jobRole: 'AI Research Engineer',
    description: 'Research and develop cutting-edge AI/ML models for enterprise applications.', location: 'Bengaluru', package: '₹15 LPA',
    minCgpa: 8.5, maxArrears: 0, minTenth: 75, minTwelfth: 75, eligibleDepts: ['CSE', 'AIDS', 'AIML'], batch: '2023-2027',
    skills: ['Python', 'TensorFlow', 'Deep Learning', 'NLP'], deadline: '2026-09-10', driveDate: '2026-09-15', time: '09:00 AM', venue: 'Placement Hall-1', vacancies: 10,
    process: ['Resume Screening', 'Online Test', 'Technical Interview (2 rounds)', 'HR Interview'], hrContact: 'Dr. K. Priya', status: 'published',
    eligibleStudents: [], notEligibleStudents: [], applicants: [],
  },
];

export const HOSTELS: Hostel[] = [
  { block: 'Block-A', type: 'Boys', capacity: 120, occupied: 108, warden: 'Prof. M. Rajesh' },
  { block: 'Block-B', type: 'Boys', capacity: 100, occupied: 89, warden: 'Prof. M. Rajesh' },
  { block: 'Block-C', type: 'Boys', capacity: 80, occupied: 72, warden: 'Prof. M. Rajesh' },
  { block: 'Block-G1', type: 'Girls', capacity: 100, occupied: 95, warden: 'Dr. S. Bhuvana' },
  { block: 'Block-G2', type: 'Girls', capacity: 80, occupied: 76, warden: 'Dr. S. Bhuvana' },
];

export const BUSES: Bus[] = [
  { busNo: 'BUS-01', driver: 'Murugan', route: 'Salem → College', stops: ['Main Bus Stand', 'Railway Station', 'Five Roads', 'College'], capacity: 50, occupied: 42 },
  { busNo: 'BUS-02', driver: 'Sakthivel', route: 'Erode → College', stops: ['Erode Junction', 'Perundurai', 'Chithode', 'College'], capacity: 50, occupied: 38 },
  { busNo: 'BUS-03', driver: 'Ramesh', route: 'Coimbatore → College', stops: ['Gandhipuram', 'Saravanampatti', 'Karpagam', 'College'], capacity: 55, occupied: 45 },
  { busNo: 'BUS-04', driver: 'Anbu', route: 'Dharmapuri → College', stops: ['Dharmapuri Bus Stand', 'Palacode', 'Pennagaram', 'College'], capacity: 45, occupied: 31 },
  { busNo: 'BUS-05', driver: 'Velu', route: 'Namakkal → College', stops: ['Namakkal Bus Stand', 'Mohanur', 'Pudansandai', 'College'], capacity: 45, occupied: 29 },
  { busNo: 'BUS-06', driver: 'Senthil', route: 'Attur → College', stops: ['Attur Bus Stand', 'Gangavalli', 'Thammampatti', 'College'], capacity: 40, occupied: 24 },
  { busNo: 'BUS-07', driver: 'Karthik', route: 'Salem → College', stops: ['Main Bus Stand', 'New Bus Stand', 'Lakshmi Nagar', 'College'], capacity: 50, occupied: 40 },
  { busNo: 'BUS-08', driver: 'Prabhu', route: 'Rasipuram → College', stops: ['Rasipuram', 'Vazhapadi', 'Belur', 'College'], capacity: 40, occupied: 27 },
];

export const EVENTS: Event[] = [
  { id: 'E1', title: 'Smart India Hackathon 2026', type: 'Hackathon', date: '2026-08-15', venue: 'Innovation Centre', description: '48-hour national-level hackathon for innovative tech solutions.', organizer: 'Coding Club', status: 'upcoming' },
  { id: 'E2', title: 'Placement Drive — InnovateX', type: 'Placement', date: '2026-08-25', venue: 'Placement Hall-1', description: 'Final placement drive for 2027 graduating batch.', organizer: 'HR & Placement Cell', status: 'upcoming' },
  { id: 'E3', title: 'TechnoFest 2026', type: 'Technical Symposium', date: '2026-09-10', venue: 'Auditorium', description: 'Annual technical symposium featuring paper presentations, coding contests and robotics.', organizer: 'CSE Department', status: 'upcoming' },
  { id: 'E4', title: 'Cultural Night — Kalakshetra', type: 'Cultural', date: '2026-09-20', venue: 'Open Air Auditorium', description: 'Grand cultural evening with music, dance and drama performances.', organizer: 'Cultural Committee', status: 'upcoming' },
  { id: 'E5', title: 'AI & ML Workshop', type: 'Workshop', date: '2026-08-12', venue: 'Seminar Hall', description: 'Hands-on workshop on deep learning and neural networks.', organizer: 'AI Club', status: 'upcoming' },
  { id: 'E6', title: 'Sports Day 2026', type: 'Sports', date: '2026-10-05', venue: 'Sports Ground', description: 'Annual athletics meet with track and field events.', organizer: 'Sports Department', status: 'upcoming' },
  { id: 'E7', title: 'Industry Connect Seminar', type: 'Seminar', date: '2026-08-08', venue: 'Seminar Hall', description: 'Industry leaders share insights on emerging tech trends.', organizer: 'Placement Cell', status: 'completed' },
  { id: 'E8', title: 'Robotics Challenge', type: 'Competition', date: '2026-07-25', venue: 'Robotics Lab', description: 'Inter-college robotics competition with obstacle courses.', organizer: 'Robotics Club', status: 'completed' },
  { id: 'E9', title: 'Hack the Code 2026', type: 'Coding Contest', date: '2026-08-30', venue: 'Computer Lab-3', description: 'Competitive programming contest with prizes for top performers.', organizer: 'Coding Club', status: 'upcoming' },
  { id: 'E10', title: 'Entrepreneurship Summit', type: 'Summit', date: '2026-09-15', venue: 'Auditorium', description: 'Summit connecting student entrepreneurs with investors and mentors.', organizer: 'Entrepreneurship Club', status: 'upcoming' },
];

export const CLUBS: Club[] = [
  { id: 'CL1', name: 'Coding Club', category: 'Technical', coordinator: 'Dr. R. Senthil Kumar', members: 320, description: 'Competitive programming, hackathons and coding challenges.' },
  { id: 'CL2', name: 'AI Club', category: 'Technical', coordinator: 'Dr. M. Priya', members: 210, description: 'Exploring artificial intelligence, ML and deep learning.' },
  { id: 'CL3', name: 'Robotics Club', category: 'Technical', coordinator: 'Prof. A. Venkatesh', members: 150, description: 'Building robots and autonomous systems.' },
  { id: 'CL4', name: 'Design Club', category: 'Creative', coordinator: 'Dr. S. Bhuvana', members: 120, description: 'UI/UX design, graphic design and creative visual arts.' },
  { id: 'CL5', name: 'Photography Club', category: 'Creative', coordinator: 'Prof. T. Suresh', members: 180, description: 'Capturing moments — photography walks, contests and exhibitions.' },
  { id: 'CL6', name: 'Music Club', category: 'Cultural', coordinator: 'Dr. K. Lavanya', members: 140, description: 'Vocal and instrumental music — bands, performances and jam sessions.' },
  { id: 'CL7', name: 'Dance Club', category: 'Cultural', coordinator: 'Prof. R. Mahesh', members: 110, description: 'Choreography, cultural dance forms and stage performances.' },
  { id: 'CL8', name: 'Entrepreneurship Club', category: 'Professional', coordinator: 'Dr. V. Anand', members: 95, description: 'Startup incubation, pitch sessions and entrepreneurship mentoring.' },
  { id: 'CL9', name: 'Eco Club', category: 'Social', coordinator: 'Dr. N. Gayathri', members: 130, description: 'Sustainability initiatives, tree plantation and environmental awareness.' },
  { id: 'CL10', name: 'NSS', category: 'Social', coordinator: 'Prof. K. Senthil', members: 250, description: 'National Service Scheme — community service and social outreach.' },
  { id: 'CL11', name: 'NCC', category: 'Social', coordinator: 'Dr. L. Suresh', members: 80, description: 'National Cadet Corps — discipline, leadership and national service.' },
];

export const SPORTS: SportsItem[] = [
  { name: 'Cricket', coach: 'R. Suresh', captain: 'Karthik Raj', achievements: 'Inter-college champions 2025' },
  { name: 'Football', coach: 'M. Anbu', captain: 'Vignesh Kumar', achievements: 'District runners-up 2025' },
  { name: 'Basketball', coach: 'S. Dinesh', captain: 'Arjun Kumar', achievements: 'State quarter-finalists 2025' },
  { name: 'Volleyball', coach: 'P. Surya', captain: 'Harish Sharma', achievements: 'Zonal champions 2025' },
  { name: 'Badminton', coach: 'K. Vimal', captain: 'Divya Lakshmi', achievements: 'Inter-college winners 2025' },
  { name: 'Athletics', coach: 'R. Prabhu', captain: 'Manoj Verma', achievements: '5 gold medals at state meet' },
  { name: 'Kabaddi', coach: 'T. Senthil', captain: 'Sanjay Nair', achievements: 'District champions 2025' },
  { name: 'Chess', coach: 'V. Mohan', captain: 'Aishwarya Rao', achievements: 'State-level runners-up 2025' },
  { name: 'Table Tennis', coach: 'N. Meena', captain: 'Pranav Gupta', achievements: 'Inter-college winners 2024' },
];

export const RESEARCH: ResearchItem[] = [
  { title: 'Deep Learning Approach for Early Diabetes Detection', type: 'Publication', author: 'Dr. M. Priya', department: 'AIDS', year: 2025 },
  { title: 'IoT-Based Smart Agriculture Monitoring System', type: 'Project', author: 'Prof. A. Venkatesh', department: 'ECE', year: 2025 },
  { title: 'Adversarial Robustness in Neural Networks', type: 'Publication', author: 'Dr. S. Arumugam', department: 'AIML', year: 2026 },
  { title: 'Renewable Energy Integration in Smart Grids', type: 'Project', author: 'Dr. P. Saravanan', department: 'EEE', year: 2025 },
  { title: 'Autonomous Robot Navigation Using SLAM', type: 'Patent', author: 'Prof. T. Suresh', department: 'MECH', year: 2024 },
  { title: 'Sustainable Concrete with Recycled Aggregates', type: 'Publication', author: 'Dr. N. Dinesh', department: 'CIVIL', year: 2025 },
  { title: 'Federated Learning for Privacy-Preserving Healthcare', type: 'Publication', author: 'Dr. R. Senthil Kumar', department: 'CSE', year: 2026 },
  { title: 'Blockchain-Based Academic Credential Verification', type: 'Project', author: 'Dr. K. Lavanya', department: 'IT', year: 2025 },
];

export const NEWS: NewsArticle[] = [
  { id: 'N1', title: 'THE SMART AMS Launches QR-Based Smart ID System', date: '2026-08-01', category: 'Technology', excerpt: 'New campus-wide smart ID system enables seamless entry, attendance and library access.', content: 'The institution has launched a state-of-the-art QR-based Smart ID system that connects every student service through a single secure identity. The system enables campus gate entry, bus boarding, hostel check-in, library access and classroom attendance — all through one scan.' },
  { id: 'N2', title: 'Arjun Kumar Wins Smart India Hackathon 2025', date: '2026-03-15', category: 'Achievement', excerpt: 'CSE final-year student secures first prize at the national-level hackathon.', content: 'Arjun Kumar (TSAMS23CSE001) led Team Quantum to victory at the Smart India Hackathon 2025, developing an AI-powered disaster management system. The team received a cash prize of ₹1,00,000 and internship offers from leading tech companies.' },
  { id: 'N3', title: 'InnovateX Technologies Campus Placement Drive Announced', date: '2026-07-20', category: 'Placement', excerpt: 'Leading tech company to conduct placement drive on August 25.', content: 'InnovateX Technologies will conduct a placement drive for the 2027 graduating batch on August 25, 2026. The company is offering a package of ₹8.5 LPA for the Software Engineer Trainee role. Eligible students from CSE, IT, AIDS and AIML departments can apply.' },
  { id: 'N4', title: 'New Artificial Intelligence & Data Science Lab Inaugurated', date: '2026-06-10', category: 'Infrastructure', excerpt: 'State-of-the-art AI lab with GPU computing clusters opens.', content: 'The new AI & DS laboratory features 40 high-performance workstations with NVIDIA RTX GPUs, supporting deep learning, computer vision and NLP research. The lab was inaugurated by the Chairman, Dr. V. Ramanathan.' },
  { id: 'N5', title: 'College Signs MoU with CloudNet Solutions', date: '2026-05-15', category: 'Partnership', excerpt: 'Strategic partnership for student internships and industry training.', content: 'THE SMART AMS has signed a Memorandum of Understanding with CloudNet Solutions to provide internship opportunities, industry-mentored projects and placement support for students across all engineering departments.' },
  { id: 'N6', title: 'Research Paper Accepted at IEEE International Conference', date: '2026-04-22', category: 'Research', excerpt: 'Faculty paper on federated learning accepted at IEEE conference.', content: 'Dr. R. Senthil Kumar\'s research paper on "Federated Learning for Privacy-Preserving Healthcare Analytics" has been accepted for presentation at the IEEE International Conference on Machine Learning Applications 2026.' },
];

export const TESTIMONIALS: Testimonial[] = [
  { id: 'T1', name: 'Arjun Kumar', role: 'Software Engineer, InnovateX Technologies', batch: '2023-2027', quote: 'THE SMART AMS gave me the perfect platform — from coding clubs to hackathons to placements. The Smart ID system made campus life seamless and the placement cell prepared me thoroughly for my dream job.' },
  { id: 'T2', name: 'Divya Lakshmi', role: 'Data Analyst, DataSphere Labs', batch: '2022-2026', quote: 'The centralized student profile meant my projects, certifications and achievements were all tracked in one place. When placement season came, I had everything ready. Truly a smart system.' },
  { id: 'T3', name: 'Karthik Raj', role: 'DevOps Engineer, CloudNet Solutions', batch: '2021-2025', quote: 'The faculty mentorship and industry-aligned curriculum at THE SMART AMS shaped my career. The QR-based attendance and campus access made daily life so efficient.' },
  { id: 'T4', name: 'Aishwarya Rao', role: 'AI Research Engineer, NeuralWorks AI', batch: '2021-2025', quote: 'From the AI Club to research publications, every opportunity was connected through my student profile. The 360° view helped me track my growth and present my best self to recruiters.' },
];

export const SCAN_DEVICES: ScanDevice[] = [
  { id: 'SCAN-GATE-01', name: 'Main Gate Scanner', module: 'Campus Gate', location: 'Main Entrance', status: 'online', lastOnline: '2026-08-05 08:45', operator: 'Security' },
  { id: 'SCAN-BUS-07', name: 'Bus-07 Scanner', module: 'Transport', location: 'BUS-07', status: 'online', lastOnline: '2026-08-05 07:42', operator: 'Karthik (Driver)' },
  { id: 'SCAN-LIB-01', name: 'Library Entry Scanner', module: 'Library', location: 'Central Library', status: 'online', lastOnline: '2026-08-05 10:51', operator: 'S. Bhuvana' },
  { id: 'SCAN-HOSTEL-A01', name: 'Hostel Block-A Scanner', module: 'Hostel', location: 'Block-A Entrance', status: 'online', lastOnline: '2026-08-05 07:18', operator: 'Prof. M. Rajesh' },
  { id: 'SCAN-CLASS-CSE', name: 'CSE Classroom Scanner', module: 'Classroom', location: 'CSE Block, Room 301', status: 'online', lastOnline: '2026-08-05 09:02', operator: 'Dr. R. Senthil Kumar' },
  { id: 'SCAN-LAB-01', name: 'Lab-1 Scanner', module: 'Laboratory', location: 'Computer Lab-1', status: 'offline', lastOnline: '2026-08-04 16:30', operator: 'Lab Assistant' },
  { id: 'SCAN-MESS-01', name: 'Mess Scanner', module: 'Mess', location: 'Main Mess Hall', status: 'online', lastOnline: '2026-08-05 08:03', operator: 'Mess Manager' },
  { id: 'SCAN-EXAM-01', name: 'Exam Hall Scanner', module: 'Examination', location: 'Exam Hall-1', status: 'offline', lastOnline: '2026-07-28 12:00', operator: 'Invigilator' },
];

export const INVENTORY: InventoryItem[] = [
  { id: 'INV001', name: 'Dell Desktop Computer', category: 'Computers', assetId: 'AST-PC-001', location: 'Computer Lab-1', condition: 'good', quantity: 40 },
  { id: 'INV002', name: 'Epson Projector', category: 'Projectors', assetId: 'AST-PRJ-001', location: 'Room 201', condition: 'good', quantity: 1 },
  { id: 'INV003', name: 'Oscilloscope', category: 'Lab Equipment', assetId: 'AST-LAB-001', location: 'ECE Lab', condition: 'good', quantity: 15 },
  { id: 'INV004', name: 'Student Desk', category: 'Furniture', assetId: 'AST-FUR-001', location: 'Classroom 101', condition: 'fair', quantity: 45 },
  { id: 'INV005', name: 'Cisco Router', category: 'Network Equipment', assetId: 'AST-NET-001', location: 'Server Room', condition: 'good', quantity: 5 },
  { id: 'INV006', name: 'Cricket Kit', category: 'Sports Equipment', assetId: 'AST-SPT-001', location: 'Sports Room', condition: 'fair', quantity: 10 },
  { id: 'INV007', name: 'NVIDIA RTX 4090 GPU', category: 'Lab Equipment', assetId: 'AST-LAB-002', location: 'AI Lab', condition: 'good', quantity: 8 },
  { id: 'INV008', name: 'HP Laser Printer', category: 'Computers', assetId: 'AST-PC-002', location: 'Library', condition: 'good', quantity: 3 },
];

export const MAINTENANCE: MaintenanceRequest[] = [
  { id: 'MNT001', category: 'Electrical', description: 'Tube light not working in Room 203', location: 'CSE Block, Room 203', status: 'open', reportedDate: '2026-08-03' },
  { id: 'MNT002', category: 'Computer', description: 'PC-15 in Lab-1 not booting', location: 'Computer Lab-1', status: 'assigned', reportedDate: '2026-08-02', assignedTo: 'IT Support' },
  { id: 'MNT003', category: 'Plumbing', description: 'Water leakage in hostel washroom', location: 'Hostel Block-A, Floor 2', status: 'in_progress', reportedDate: '2026-08-01', assignedTo: 'Plumbing Team' },
  { id: 'MNT004', category: 'Furniture', description: 'Broken chair in classroom', location: 'Room 105', status: 'completed', reportedDate: '2026-07-28' },
  { id: 'MNT005', category: 'Network', description: 'Wi-Fi slow in library', location: 'Central Library', status: 'open', reportedDate: '2026-08-04' },
];

export const FACILITIES = [
  { name: 'Smart Classrooms', icon: 'Monitor', desc: '120+ tech-enabled classrooms with interactive displays' },
  { name: 'Central Library', icon: 'BookOpen', desc: '50,000+ books, digital library and study spaces' },
  { name: 'Digital Library', icon: 'Tablet', desc: '24/7 access to e-books, journals and research papers' },
  { name: 'Laboratories', icon: 'FlaskConical', desc: '45+ specialized labs across all departments' },
  { name: 'Auditorium', icon: 'Mic', desc: '500-seat auditorium for events and seminars' },
  { name: 'Seminar Hall', icon: 'Presentation', desc: 'Equipped seminar halls for workshops and talks' },
  { name: 'Innovation Centre', icon: 'Lightbulb', desc: 'Dedicated space for student innovation and startups' },
  { name: 'Incubation Centre', icon: 'Rocket', desc: 'Startup incubation with mentorship and funding' },
  { name: 'Cafeteria', icon: 'Coffee', desc: 'Hygienic multi-cuisine cafeteria for 300+ students' },
  { name: 'Hostels', icon: 'Building', desc: 'Separate boys and girls hostels with all amenities' },
  { name: 'Medical Centre', icon: 'HeartPulse', desc: '24/7 medical care with qualified doctors' },
  { name: 'Gym', icon: 'Dumbbell', desc: 'Modern fitness center with cardio and strength equipment' },
  { name: 'Sports Grounds', icon: 'Trophy', desc: 'Cricket, football, basketball and athletics grounds' },
  { name: 'ATM', icon: 'CreditCard', desc: 'On-campus ATM and banking facilities' },
  { name: 'Wi-Fi', icon: 'Wifi', desc: 'Campus-wide high-speed Wi-Fi connectivity' },
  { name: 'Parking', icon: 'CircleParking', desc: 'Spacious parking for students, faculty and visitors' },
  { name: 'Security', icon: 'ShieldCheck', desc: '24/7 security with trained personnel' },
  { name: 'CCTV Surveillance', icon: 'Camera', desc: '300+ CCTV cameras across campus' },
  { name: 'Transport', icon: 'Bus', desc: '8 bus routes covering 30+ stops' },
];

export function generateInitialData() {
  const students = generateStudents();
  ensureArjun(students);
  return { students };
}
