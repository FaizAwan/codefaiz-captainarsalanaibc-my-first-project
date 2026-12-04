/* =========================================================
   db.js – Data layer. Stores six tables in localStorage.
   Tables: students, classes, attendance, fees, exams, results
   Plus: users (login accounts, passwords are HASHED).
   ========================================================= */
const DB = (() => {
  const KEY = 'educore_v1';

  // Default seed data (first run only)
  function seed() {
    return {
      classes: [
        { id: 'C1', name: 'Class 6', section: 'A', teacher: 'teacher1', monthlyFee: 2000 },
        { id: 'C2', name: 'Class 7', section: 'A', teacher: 'teacher1', monthlyFee: 2200 },
        { id: 'C3', name: 'Class 8', section: 'B', teacher: 'teacher1', monthlyFee: 2500 }
      ],
      students: [
        { id: 'S1', admNo: 'ADM-1001', name: 'Ali Khan', gender: 'Male', dob: '2013-04-12', classId: 'C1', parentName: 'Imran Khan', phone: '0300-1111111', address: 'Lahore', status: 'Active', username: 'stu001' },
        { id: 'S2', admNo: 'ADM-1002', name: 'Sara Ahmed', gender: 'Female', dob: '2012-09-03', classId: 'C2', parentName: 'Bilal Ahmed', phone: '0301-2222222', address: 'Karachi', status: 'Active', username: 'stu002' },
        { id: 'S3', admNo: 'ADM-1003', name: 'Hamza Ali', gender: 'Male', dob: '2011-01-20', classId: 'C3', parentName: 'Nadeem Ali', phone: '0302-3333333', address: 'Islamabad', status: 'Active', username: 'stu003' }
      ],
      attendance: [
        { id: 'A1', studentId: 'S1', date: '2025-01-06', status: 'Present' },
        { id: 'A2', studentId: 'S1', date: '2025-01-07', status: 'Absent' },
        { id: 'A3', studentId: 'S1', date: '2025-01-08', status: 'Present' },
        { id: 'A4', studentId: 'S1', date: '2025-01-09', status: 'Present' },
        { id: 'A5', studentId: 'S2', date: '2025-01-06', status: 'Present' },
        { id: 'A6', studentId: 'S2', date: '2025-01-07', status: 'Late' },
        { id: 'A7', studentId: 'S2', date: '2025-01-08', status: 'Present' }
      ],
      fees: [
        { id: 'F1', studentId: 'S1', month: '2025-01', title: 'Tuition', amount: 2000, paid: 2000, dueDate: '2025-01-10', challanNo: 'CH-0001' },
        { id: 'F2', studentId: 'S1', month: '2025-02', title: 'Tuition', amount: 2000, paid: 500, dueDate: '2025-02-10', challanNo: 'CH-0002' },
        { id: 'F3', studentId: 'S2', month: '2025-01', title: 'Tuition', amount: 2200, paid: 0, dueDate: '2025-01-10', challanNo: 'CH-0003' }
      ],
      exams: [
        { id: 'E1', name: 'Midterm 2025', classId: 'C1', subject: 'Mathematics', totalMarks: 100, passMarks: 40, date: '2025-03-10' },
        { id: 'E2', name: 'Midterm 2025', classId: 'C1', subject: 'English', totalMarks: 100, passMarks: 40, date: '2025-03-11' },
        { id: 'E3', name: 'Midterm 2025', classId: 'C2', subject: 'Mathematics', totalMarks: 100, passMarks: 40, date: '2025-03-10' }
      ],
      results: [
        { id: 'R1', examId: 'E1', studentId: 'S1', obtained: 82 },
        { id: 'R2', examId: 'E2', studentId: 'S1', obtained: 35 },
        { id: 'R3', examId: 'E3', studentId: 'S2', obtained: 67 }
      ],
      // Accounts: passwords stored as salted SHA-256 hashes (filled in by auth.js on first run)
      users: []
    };
  }

  function load() {
    const raw = localStorage.getItem(KEY);
    if (!raw) {
      const data = seed();
      localStorage.setItem(KEY, JSON.stringify(data));
      return data;
    }
    return JSON.parse(raw);
  }
  function save(data) { localStorage.setItem(KEY, JSON.stringify(data)); }

  let data = load();
  const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  return {
    all() { return data; },
    reload() { data = load(); return data; },
    setUsers(users) { data.users = users; save(data); },
    list(table) { return data[table]; },
    get(table, id) { return data[table].find(r => r.id === id) || null; },
    insert(table, row) {
      const rec = { id: uid(table[0].toUpperCase()), ...row };
      data[table].push(rec); save(data); return rec;
    },
    update(table, id, patch) {
      const i = data[table].findIndex(r => r.id === id);
      if (i < 0) return null;
      data[table][i] = { ...data[table][i], ...patch, id };
      save(data); return data[table][i];
    },
    remove(table, id) {
      data[table] = data[table].filter(r => r.id !== id); save(data);
    },
    reset() { localStorage.removeItem(KEY); data = load(); }
  };
})();