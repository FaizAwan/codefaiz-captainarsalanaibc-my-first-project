/* =========================================================
   attendance.js – Mark attendance per class per day, edit,
   delete, search, and see attendance % for each student.
   Attendance % = (Present + Late) / Total days × 100
   ========================================================= */
const Attendance = (() => {
  const T = 'attendance';
  const STATUSES = ['Present', 'Absent', 'Late', 'Leave'];

  function visibleStudents(session) {
    const all = DB.list('students');
    if (session.role === 'student' || session.role === 'parent') return all.filter(s => s.id === session.linkId);
    if (session.role === 'teacher') {
      const myClasses = DB.list('classes').filter(c => c.teacher === session.username).map(c => c.id);
      return all.filter(s => myClasses.includes(s.classId));
    }
    return all;
  }

  function render(el, session) {
    const students = visibleStudents(session);
    const ids = students.map(s => s.id);
    const canEdit = session.role === 'admin' || session.role === 'teacher';
    const q = (el.dataset.q || '').toLowerCase();
    const date = el.dataset.date || UI.today();

    // Summary per student (attendance %)
    const summary = students.map(s => {
      const recs = DB.list(T).filter(a => a.studentId === s.id);
      const present = recs.filter(a => a.status === 'Present' || a.status === 'Late').length;
      const pct = recs.length ? present / recs.length * 100 : 0;
      return { s, total: recs.length, present, absent: recs.filter(a => a.status === 'Absent').length, pct };
    }).filter(r => !q || r.s.name.toLowerCase().includes(q) || r.s.admNo.toLowerCase().includes(q));

    // Records for list
    const records = DB.list(T).filter(a => ids.includes(a.studentId))
      .filter(a => !q || (DB.get('students', a.studentId) || {}).name?.toLowerCase().includes(q) || a.date.includes(q))
      .sort((a, b) => b.date.localeCompare(a.date));

    el.innerHTML = `
      <div class="page-head">
        <h2>Attendance</h2>
        <div class="toolbar no-print">
          <input type="search" id="att-search" placeholder="Search student or date…" value="${UI.esc(el.dataset.q || '')}" />
          ${canEdit ? `<input type="date" id="att-date" value="${date}" style="width:auto;margin:0" />
          <button class="btn btn-primary" id="att-mark">+ Mark Attendance</button>` : ''}
        </div>
      </div>
      <div class="card">
        <h3 style="margin-top:0">Attendance % per student</h3>
        ${UI.table([
          { label: 'Student', render: r => UI.esc(r.s.name) },
          { label: 'Days', render: r => r.total },
          { label: 'Present', render: r => r.present },
          { label: 'Absent', render: r => r.absent },
          { label: 'Attendance %', render: r => `<span class="pct-bar"><span style="width:${r.pct}%"></span></span> ${UI.pct(r.pct)}` }
        ], summary)}
      </div>
      <h3>Daily records</h3>
      ${UI.table([
        { label: 'Date', key: 'date' },
        { label: 'Student', render: a => UI.esc((DB.get('students', a.studentId) || {}).name || '-') },
        { label: 'Status', render: a => `<span class="badge ${a.status === 'Present' ? 'ok' : a.status === 'Absent' ? 'bad' : 'mid'}">${a.status}</span>` }
      ], records, canEdit ? a => `
        <button class="btn btn-sm btn-warn" data-edit="${a.id}">Edit</button>
        <button class="btn btn-sm btn-danger" data-del="${a.id}">Delete</button>` : null)}`;

    const search = el.querySelector('#att-search');
    search.addEventListener('input', () => { el.dataset.q = search.value; render(el, session); el.querySelector('#att-search').focus(); });
    if (canEdit) {
      el.querySelector('#att-date').onchange = (e) => { el.dataset.date = e.target.value; markDay(el, session, e.target.value); };
      el.querySelector('#att-mark').onclick = () => markDay(el, session, el.querySelector('#att-date').value);
      el.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => editOne(el, session, b.dataset.edit));
      el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
        if (!UI.confirm('Delete this attendance record?')) return;
        DB.remove(T, b.dataset.del); UI.toast('Record deleted'); render(el, session);
      });
    }
  }

  // Bulk mark for one day: shows one row per student with a status select
  function markDay(el, session, date) {
    const students = visibleStudents(session);
    const rows = students.map(s => {
      const existing = DB.list(T).find(a => a.studentId === s.id && a.date === date);
      return `<div class="form-grid" style="grid-template-columns:1fr 130px;align-items:center;margin-bottom:6px">
        <span>${UI.esc(s.name)}</span>
        <select name="${s.id}">${STATUSES.map(st => `<option ${existing && existing.status === st ? 'selected' : ''}>${st}</option>`).join('')}</select>
      </div>`;
    }).join('');
    const back = document.createElement('div');
    back.className = 'modal-back';
    back.innerHTML = `<div class="modal"><h3>Attendance for ${date}</h3>${rows || '<p>No students.</p>'}
      <div class="modal-actions"><button class="btn btn-light" data-cancel>Cancel</button><button class="btn btn-primary" data-save>Save</button></div></div>`;
    document.body.appendChild(back);
    back.querySelector('[data-cancel]').onclick = () => back.remove();
    back.querySelector('[data-save]').onclick = () => {
      back.querySelectorAll('select').forEach(sel => {
        const id = sel.name;
        const rec = DB.list(T).find(a => a.studentId === id && a.date === date);
        if (rec) DB.update(T, rec.id, { status: sel.value });
        else DB.insert(T, { studentId: id, date, status: sel.value });
      });
      back.remove(); UI.toast('Attendance saved'); render(el, session);
    };
  }

  function editOne(el, session, id) {
    const rec = DB.get(T, id);
    UI.openForm({
      title: 'Edit Attendance',
      fields: [
        { name: 'date', label: 'Date', type: 'date', required: true },
        { name: 'status', label: 'Status', type: 'select', options: STATUSES.map(s => ({ value: s, label: s })) }
      ],
      values: rec,
      onSubmit: (d) => {
        const dup = DB.list(T).find(a => a.studentId === rec.studentId && a.date === d.date && a.id !== id);
        if (dup) return 'Attendance for this date already exists.';
        DB.update(T, id, d); UI.toast('Attendance updated'); render(el, session); return null;
      }
    });
  }

  return { render, visibleStudents };
})();