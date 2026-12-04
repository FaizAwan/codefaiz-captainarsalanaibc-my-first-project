/* =========================================================
   reports.js – Printable reports: a school summary, fee report,
   attendance report and result report. Each has a Print button.
   ========================================================= */
const Reports = (() => {
  function render(el, session) {
    el.innerHTML = `
      <div class="page-head"><h2>Printable Reports</h2></div>
      <div class="grid-2">
        <div class="card"><h3>School Summary</h3><p class="note">Totals for students, classes, fees, attendance and results.</p>
          <button class="btn btn-primary" data-r="summary">🖨️ Print</button></div>
        <div class="card"><h3>Fee Report</h3><p class="note">All challans with billed, paid and balance.</p>
          <button class="btn btn-primary" data-r="fees">🖨️ Print</button></div>
        <div class="card"><h3>Attendance Report</h3><p class="note">Attendance % for every student.</p>
          <button class="btn btn-primary" data-r="attendance">🖨️ Print</button></div>
        <div class="card"><h3>Result Report</h3><p class="note">Marks, %, grade and pass/fail for every entry.</p>
          <button class="btn btn-primary" data-r="results">🖨️ Print</button></div>
      </div>`;
    el.querySelectorAll('[data-r]').forEach(b => b.onclick = () => openPrint(b.dataset.r));
  }

  function openPrint(kind) {
    const html = {
      summary: summaryHTML,
      fees: feesHTML,
      attendance: attendanceHTML,
      results: resultsHTML
    }[kind]();
    const w = window.open('', '_blank');
    w.document.write(`<html><head><title>EduCore Report</title><link rel="stylesheet" href="css/style.css"></head>
      <body style="padding:20px"><div class="doc">${html}</div>
      <script>window.onload=()=>window.print()<\/script></body></html>`);
    w.document.close();
  }

  function summaryHTML() {
    const st = DB.list('students');
    const fees = DB.list('fees');
    const billed = fees.reduce((s, f) => s + f.amount, 0);
    const paid = fees.reduce((s, f) => s + f.paid, 0);
    const avgAtt = st.length ? st.reduce((s, x) => s + Dashboard.attendancePct(x.id), 0) / st.length : 0;
    return `<h2>EduCore – School Summary</h2><p class="note" style="text-align:center">Generated ${UI.today()}</p>
      <table><tr><th>Item</th><th>Value</th></tr>
      <tr><td>Total Students</td><td>${st.length}</td></tr>
      <tr><td>Total Classes</td><td>${DB.list('classes').length}</td></tr>
      <tr><td>Total Exams</td><td>${DB.list('exams').length}</td></tr>
      <tr><td>Fees Billed</td><td>${UI.money(billed)}</td></tr>
      <tr><td>Fees Collected</td><td>${UI.money(paid)}</td></tr>
      <tr class="total-row"><td>Balance Due</td><td>${UI.money(billed - paid)}</td></tr>
      <tr><td>Average Attendance</td><td>${UI.pct(avgAtt)}</td></tr></table>`;
  }

  function feesHTML() {
    const rows = DB.list('fees');
    const billed = rows.reduce((s, f) => s + f.amount, 0);
    const paid = rows.reduce((s, f) => s + f.paid, 0);
    return `<h2>Fee Report</h2><table><tr><th>Challan</th><th>Student</th><th>Month</th><th>Amount</th><th>Paid</th><th>Balance</th><th>Status</th></tr>
      ${rows.map(f => {
        const st = DB.get('students', f.studentId) || {};
        return `<tr><td>${UI.esc(f.challanNo)}</td><td>${UI.esc(st.name)}</td><td>${UI.esc(f.month)}</td>
          <td>${UI.money(f.amount)}</td><td>${UI.money(f.paid)}</td><td>${UI.money(Fees.balance(f))}</td><td>${Fees.status(f)[0]}</td></tr>`;
      }).join('')}
      <tr class="total-row"><td colspan="3">TOTAL</td><td>${UI.money(billed)}</td><td>${UI.money(paid)}</td><td>${UI.money(billed - paid)}</td><td></td></tr></table>`;
  }

  function attendanceHTML() {
    return `<h2>Attendance Report</h2><table><tr><th>Adm No</th><th>Student</th><th>Days</th><th>Present</th><th>Absent</th><th>Attendance %</th></tr>
      ${DB.list('students').map(s => {
        const recs = DB.list('attendance').filter(a => a.studentId === s.id);
        const present = recs.filter(a => a.status === 'Present' || a.status === 'Late').length;
        const absent = recs.filter(a => a.status === 'Absent').length;
        return `<tr><td>${UI.esc(s.admNo)}</td><td>${UI.esc(s.name)}</td><td>${recs.length}</td><td>${present}</td><td>${absent}</td><td>${UI.pct(Dashboard.attendancePct(s.id))}</td></tr>`;
      }).join('')}</table>`;
  }

  function resultsHTML() {
    return `<h2>Result Report</h2><table><tr><th>Student</th><th>Exam</th><th>Subject</th><th>Obtained</th><th>Total</th><th>%</th><th>Grade</th><th>Result</th></tr>
      ${DB.list('results').map(r => {
        const ex = DB.get('exams', r.examId) || {};
        const st = DB.get('students', r.studentId) || {};
        return `<tr><td>${UI.esc(st.name)}</td><td>${UI.esc(ex.name)}</td><td>${UI.esc(ex.subject)}</td>
          <td>${r.obtained}</td><td>${ex.totalMarks}</td><td>${UI.pct(Results.pctOf(r))}</td>
          <td>${UI.grade(Results.pctOf(r))}</td><td>${Results.passed(r) ? 'Pass' : 'Fail'}</td></tr>`;
      }).join('')}</table>`;
  }

  return { render };
})();