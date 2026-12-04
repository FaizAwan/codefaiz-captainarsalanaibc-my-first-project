/* =========================================================
   results.js – Enter marks, edit, delete, search, and view the
   result card per student.
   Rules:  Percent = Obtained / Total × 100
           Pass    = Obtained >= PassMarks
           Grade   = A+ (90+), A (80+), B (70+), C (60+), D (50+), F
   Result card = all subjects, total, average %, overall grade.
   ========================================================= */
const Results = (() => {
  const T = 'results';

  function pctOf(r) {
    const ex = DB.get('exams', r.examId);
    return ex ? (r.obtained / ex.totalMarks) * 100 : 0;
  }
  function passed(r) {
    const ex = DB.get('exams', r.examId);
    return !!ex && r.obtained >= ex.passMarks;
  }

  function visible(session) {
    const all = DB.list(T);
    if (session.role === 'student' || session.role === 'parent') return all.filter(r => r.studentId === session.linkId);
    if (session.role === 'teacher') {
      const mine = DB.list('classes').filter(c => c.teacher === session.username).map(c => c.id);
      const exIds = DB.list('exams').filter(e => mine.includes(e.classId)).map(e => e.id);
      return all.filter(r => exIds.includes(r.examId));
    }
    return all;
  }

  function render(el, session) {
    const canEdit = session.role === 'admin' || session.role === 'teacher';
    const q = (el.dataset.q || '').toLowerCase();
    const rows = visible(session).filter(r => {
      const ex = DB.get('exams', r.examId) || {};
      const st = DB.get('students', r.studentId) || {};
      return !q || [ex.name, ex.subject, st.name, st.admNo].some(v => String(v || '').toLowerCase().includes(q));
    });

    // Students & their result card(s)
    const studentIds = [...new Set(visible(session).map(r => r.studentId))];
    const cardBlocks = studentIds.length && (session.role === 'student' || session.role === 'parent')
      ? studentIds.map(id => card(id)).join('') : '';

    el.innerHTML = `
      <div class="page-head">
        <h2>${session.role === 'student' || session.role === 'parent' ? 'My Result Card' : 'Results'}</h2>
        <div class="toolbar no-print">
          <input type="search" id="res-search" placeholder="Search student, exam, subject…" value="${UI.esc(el.dataset.q || '')}" />
          ${canEdit ? '<button class="btn btn-primary" id="res-add">+ Enter Marks</button>' : ''}
        </div>
      </div>
      ${cardBlocks}
      ${session.role === 'student' || session.role === 'parent' ? '' : UI.table([
        { label: 'Student', render: r => UI.esc((DB.get('students', r.studentId) || {}).name || '-') },
        { label: 'Exam', render: r => UI.esc((DB.get('exams', r.examId) || {}).name || '-') },
        { label: 'Subject', render: r => UI.esc((DB.get('exams', r.examId) || {}).subject || '-') },
        { label: 'Obtained', render: r => `${r.obtained} / ${(DB.get('exams', r.examId) || {}).totalMarks || '-'}` },
        { label: '%', render: r => UI.pct(pctOf(r)) },
        { label: 'Grade', render: r => UI.grade(pctOf(r)) },
        { label: 'Result', render: r => `<span class="badge ${passed(r) ? 'ok' : 'bad'}">${passed(r) ? 'Pass' : 'Fail'}</span>` }
      ], rows.filter(r => r.examId), canEdit ? r => `
        <button class="btn btn-sm btn-warn" data-edit="${r.id}">Edit</button>
        <button class="btn btn-sm btn-danger" data-del="${r.id}">Delete</button>` : null)}`;

    const search = el.querySelector('#res-search');
    search.addEventListener('input', () => { el.dataset.q = search.value; render(el, session); el.querySelector('#res-search').focus(); });
    el.querySelectorAll('[data-print-card]').forEach(b => b.onclick = () => window.print());
    if (canEdit) {
      el.querySelector('#res-add').onclick = () => openForm(el, session);
      el.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => openForm(el, session, b.dataset.edit));
      el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
        if (!UI.confirm('Delete this mark entry?')) return;
        DB.remove(T, b.dataset.del); UI.toast('Result deleted'); render(el, session);
      });
    }
  }

  // Result card for one student (used by student/parent and reports)
  function card(studentId) {
    const st = DB.get('students', studentId);
    if (!st) return '';
    const cls = DB.get('classes', st.classId) || {};
    const recs = DB.list(T).filter(r => r.studentId === studentId && DB.get('exams', r.examId));
    const totalObt = recs.reduce((s, r) => s + r.obtained, 0);
    const totalMax = recs.reduce((s, r) => s + DB.get('exams', r.examId).totalMarks, 0);
    const avg = totalMax ? totalObt / totalMax * 100 : 0;
    const allPass = recs.length > 0 && recs.every(passed);
    return `<div class="doc card" style="margin-bottom:18px">
      <h2>Result Card</h2>
      <div class="head-row">
        <div><b>Name:</b> ${UI.esc(st.name)}<br><b>Adm No:</b> ${UI.esc(st.admNo)}</div>
        <div><b>Class:</b> ${UI.esc(cls.name || '')} ${UI.esc(cls.section || '')}<br><b>Date:</b> ${UI.today()}</div>
      </div>
      <div class="table-wrap" style="box-shadow:none;margin-top:12px"><table>
        <thead><tr><th>Exam</th><th>Subject</th><th>Marks</th><th>%</th><th>Grade</th><th>Result</th></tr></thead>
        <tbody>${recs.map(r => {
          const ex = DB.get('exams', r.examId);
          return `<tr><td>${UI.esc(ex.name)}</td><td>${UI.esc(ex.subject)}</td>
            <td>${r.obtained} / ${ex.totalMarks}</td><td>${UI.pct(pctOf(r))}</td>
            <td>${UI.grade(pctOf(r))}</td><td>${passed(r) ? 'Pass' : 'Fail'}</td></tr>`;
        }).join('') || '<tr><td colspan="6" class="empty">No marks yet.</td></tr>'}
        <tr class="total-row"><td colspan="2">Total</td><td>${totalObt} / ${totalMax}</td><td>${UI.pct(avg)}</td>
          <td>${UI.grade(avg)}</td><td>${allPass ? 'PASS' : recs.length ? 'FAIL' : '-'}</td></tr>
        </tbody></table></div>
      <div class="no-print" style="margin-top:12px"><button class="btn btn-primary" data-print-card>🖨️ Print Result Card</button></div>
    </div>`;
  }

  function openForm(el, session, id) {
    const existing = id ? DB.get(T, id) : {};
    const exams = DB.list('exams').map(e => {
      const c = DB.get('classes', e.classId) || {};
      return { value: e.id, label: `${e.name} – ${e.subject} (${c.name || ''} ${c.section || ''})` };
    });
    const students = DB.list('students').map(s => ({ value: s.id, label: `${s.name} (${s.admNo})` }));
    UI.openForm({
      title: id ? 'Edit Marks' : 'Enter Marks',
      fields: [
        { name: 'examId', label: 'Exam / Subject', type: 'select', options: exams, required: true, full: true },
        { name: 'studentId', label: 'Student', type: 'select', options: students, required: true, full: true },
        { name: 'obtained', label: 'Marks Obtained', type: 'number', min: 0, step: '0.5', required: true }
      ],
      values: existing,
      onSubmit: (d) => {
        const ex = DB.get('exams', d.examId);
        const obt = Number(d.obtained);
        if (!ex) return 'Choose a valid exam.';
        if (obt < 0 || obt > ex.totalMarks) return `Marks must be between 0 and ${ex.totalMarks}.`;
        const dup = DB.list(T).find(r => r.examId === d.examId && r.studentId === d.studentId && r.id !== id);
        if (dup) return 'Marks for this student in this exam already exist.';
        d.obtained = obt;
        if (id) { DB.update(T, id, d); UI.toast('Marks updated'); }
        else { DB.insert(T, d); UI.toast('Marks saved'); }
        render(el, session); return null;
      }
    });
  }

  return { render, card, pctOf, passed };
})();