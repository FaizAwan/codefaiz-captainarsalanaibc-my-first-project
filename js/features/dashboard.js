/* =========================================================
   dashboard.js – Totals & quick stats, shown per role.
   Admin/teacher see school-wide totals; student & parent see
   only their own child's numbers.
   ========================================================= */
const Dashboard = (() => {
  // Attendance % = Present days / Total marked days × 100
  // (Late counts as present; Absent does not.)
  function attendancePct(studentId) {
    const recs = DB.list('attendance').filter(a => a.studentId === studentId);
    if (!recs.length) return 0;
    const present = recs.filter(a => a.status === 'Present' || a.status === 'Late').length;
    return (present / recs.length) * 100;
  }

  // Fee due = sum(amount) - sum(paid)  for one student
  function feeDue(studentId) {
    return DB.list('fees').filter(f => f.studentId === studentId)
      .reduce((s, f) => s + (f.amount - f.paid), 0);
  }

  function render(el, session) {
    if (session.role === 'student' || session.role === 'parent') {
      return renderOwn(el, session.linkId);
    }
    const students = DB.list('students');
    const classes = DB.list('classes');
    const fees = DB.list('fees');
    const totalBilled = fees.reduce((s, f) => s + f.amount, 0);
    const totalPaid = fees.reduce((s, f) => s + f.paid, 0);
    const totalDue = totalBilled - totalPaid;
    const avgAtt = students.length
      ? students.reduce((s, st) => s + attendancePct(st.id), 0) / students.length : 0;
    const passed = DB.list('results').filter(r => {
      const ex = DB.get('exams', r.examId);
      return ex && (r.obtained / ex.totalMarks) * 100 >= (ex.passMarks / ex.totalMarks) * 100;
    }).length;
    const totalResults = DB.list('results').length;

    el.innerHTML = `
      <div class="page-head"><h2>Welcome, ${UI.esc(session.username)} 👋</h2><span class="note">${UI.today()}</span></div>
      <div class="stats">
        <div class="stat"><div class="label">Students</div><div class="value">${students.length}</div></div>
        <div class="stat green"><div class="label">Classes</div><div class="value">${classes.length}</div></div>
        <div class="stat"><div class="label">Avg Attendance</div><div class="value">${UI.pct(avgAtt)}</div></div>
        <div class="stat orange"><div class="label">Fees Billed</div><div class="value">${UI.money(totalBilled)}</div></div>
        <div class="stat green"><div class="label">Fees Collected</div><div class="value">${UI.money(totalPaid)}</div></div>
        <div class="stat red"><div class="label">Fees Due</div><div class="value">${UI.money(totalDue)}</div></div>
        <div class="stat"><div class="label">Pass Rate</div><div class="value">${totalResults ? UI.pct(passed / totalResults * 100) : '0%'}</div></div>
      </div>
      <div class="card">
        <h3 style="margin-top:0">Students by class</h3>
        ${UI.table([
          { label: 'Class', render: c => `${UI.esc(c.name)} - ${UI.esc(c.section)}` },
          { label: 'Students', render: c => students.filter(s => s.classId === c.id).length },
          { label: 'Monthly Fee', render: c => UI.money(c.monthlyFee) }
        ], classes)}
      </div>`;
  }

  function renderOwn(el, studentId) {
    const st = DB.get('students', studentId);
    if (!st) { el.innerHTML = '<div class="card">No student is linked to this account.</div>'; return; }
    const cls = DB.get('classes', st.classId);
    const results = DB.list('results').filter(r => r.studentId === st.id);
    const avgMarks = results.length
      ? results.reduce((s, r) => s + (r.obtained / DB.get('exams', r.examId).totalMarks) * 100, 0) / results.length : 0;
    el.innerHTML = `
      <div class="page-head"><h2>${UI.esc(st.name)}</h2><span class="badge info">${UI.esc(cls ? cls.name + ' ' + cls.section : '')}</span></div>
      <div class="stats">
        <div class="stat green"><div class="label">Attendance</div><div class="value">${UI.pct(attendancePct(st.id))}</div></div>
        <div class="stat red"><div class="label">Fees Due</div><div class="value">${UI.money(feeDue(st.id))}</div></div>
        <div class="stat"><div class="label">Exams Taken</div><div class="value">${results.length}</div></div>
        <div class="stat orange"><div class="label">Average Marks</div><div class="value">${UI.pct(avgMarks)}</div></div>
      </div>
      <div class="card"><p class="note">Use the menu to view attendance, fee challans, and your result card.</p></div>`;
  }

  return { render, attendancePct, feeDue };
})();