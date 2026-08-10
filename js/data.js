/* ===== The Ledger — seed data ===== */

// The four core subjects tracked for every student.
const SUBJECTS = ["Programming", "Database", "Networks", "Communication"];

// Department palette used consistently across charts and pills.
const DEPARTMENTS = [
  "Software Engineering",
  "Computer Science",
  "Artificial Intelligence",
  "Data Science",
  "Cyber Security",
];

// Seed records so the dashboard is meaningful on first load.
// (Only used if localStorage is empty.)
const SEED_STUDENTS = [
  { id: "s1", name: "Ayesha Khan", roll: "FA23-BSSE-179", department: "Software Engineering", semester: "5", email: "ayesha.khan@lgu.edu.pk", subjects: { Programming: 92, Database: 88, Networks: 85, Communication: 90 } },
  { id: "s2", name: "Hassan Raza", roll: "FA23-BSCS-011", department: "Computer Science", semester: "5", email: "hassan.raza@lgu.edu.pk", subjects: { Programming: 76, Database: 70, Networks: 68, Communication: 74 } },
  { id: "s3", name: "Fatima Noor", roll: "FA23-BSAI-027", department: "Artificial Intelligence", semester: "3", email: "fatima.noor@lgu.edu.pk", subjects: { Programming: 95, Database: 93, Networks: 91, Communication: 89 } },
  { id: "s4", name: "Zainab Malik", roll: "FA22-BSDS-052", department: "Data Science", semester: "7", email: "zainab.malik@lgu.edu.pk", subjects: { Programming: 64, Database: 58, Networks: 61, Communication: 66 } },
  { id: "s5", name: "Bilal Ahmed", roll: "FA23-BSCY-009", department: "Cyber Security", semester: "3", email: "bilal.ahmed@lgu.edu.pk", subjects: { Programming: 55, Database: 48, Networks: 52, Communication: 60 } },
  { id: "s6", name: "Sara Iqbal", roll: "FA22-BSSE-034", department: "Software Engineering", semester: "7", email: "sara.iqbal@lgu.edu.pk", subjects: { Programming: 82, Database: 79, Networks: 84, Communication: 81 } },
  { id: "s7", name: "Usman Tariq", roll: "FA23-BSCS-063", department: "Computer Science", semester: "1", email: "usman.tariq@lgu.edu.pk", subjects: { Programming: 40, Database: 45, Networks: 38, Communication: 50 } },
  { id: "s8", name: "Mahnoor Sheikh", roll: "FA22-BSAI-018", department: "Artificial Intelligence", semester: "7", email: "mahnoor.sheikh@lgu.edu.pk", subjects: { Programming: 88, Database: 90, Networks: 86, Communication: 92 } },
];
