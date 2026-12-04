/* =========================================================
   exams.js – Exam setup: add, edit, delete, search exams
   (one exam = one subject for one class).
   ========================================================= */
const Exams = (() => {
  const T = 'exams';

  function render(el, session) {
    const canEdit = session.role === 'admin' || session.role === 'teacher';
    const q = (el.dataset.q || '').toLowerCase();
    let rows = DB.list(T);
    if (session.role === 'teacher') {
      const mine = DB.list('classes').filter(c => c.teacher === session.username).map(c => c.id);
      rows = rows.filter(e => mine.includes(e.classId));
    }
    rows = rows.filter(e => {
      const cls = DB.get('classes', e.classId) || {};
      return !q || [e.name, e.subject, cls.name, e.date].some(v => String(v || '').toLowerCase().includes(q));
    });

    el.innerHTML = `
      <div class="page-head">
        <h2>Exams</h2>
        <div class="toolbar no-print">
          <input type="search" id="ex-search" placeholder="Search exam, subject, class…" value="${UI.esc(el.dataset.q || '')}" />
          ${canEdit ? '<button class="btn btn-primary" id="ex-add">+ Add Exam</button>' : ''}
        </div>
      </div>
      ${UI.table([
        { label: 'Exam', key: 'name' },
        { label: 'Class', render: e => { const c = DB.get('classes', e.classId); return c ? `${UI.esc(c.name)} ${UI.esc(c.section)}` : '-'; } },
        { label: 'Subject', key: 'subject' },
        { label: 'Date', key: 'date' },
        { label: 'Total', key: 'totalMarks' },
        { label: 'Pass', key: 'passMarks' }
      ], rows, canEdit ? e => `
        <button class="btn btn-sm btn-warn" data-edit="${e.id}">Edit</button>
        <button class="btn btn-sm btn-danger" data-del="${e.id}">Delete</button>` : null)}`;

    const search = el.querySelector('#ex-search');
    search.addEventListener('input', () => { el.dataset.q = search.value; render(el, session); el.querySelector('#ex-search').focus(); });
    if (canEdit) {
      el.querySelector('#ex-add').onclick = () => openForm(el, session);
      el.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => openForm(el, session, b.dataset.edit));
      el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
        if (!UI.confirm('Delete this exam and all its results?')) return;
        DB.list('results').filter(r => r.examId === b.dataset.del).forEach(r => DB.remove('results', r.id));
        DB.remove(T, b.dataset.del); UI.toast('Exam deleted'); render(el, session);
      });
    }
  }

  function openForm(el, session, id) {
    const existing = id ? DB.get(T, id) : { totalMarks: 100, passMarks: 40, date: UI.today() };
    const classes = DB.list('classes').map(c => ({ value: c.id, label: `${c.name} - ${c.section}` }));
    UI.openForm({
      title: id ? 'Edit Exam' : 'New Exam',
      fields: [
        { name: 'name', label: 'Exam Name (e.g. Midterm 2025)', required: true, full: true },
        { name: 'classId', label: 'Class', type: 'select', options: classes, required: true },
        { name: 'subject', label: 'Subject', required: true },
        { name: 'date', label: 'Date', type: 'date', required: true },
        { name: 'totalMarks', label: 'Total Marks', type: 'number', min: 1, required: true },
        { name: 'passMarks', label: 'Pass Marks', type: 'number', min: 0, required: true }
      ],
      values: existing,
      onSubmit: (d) => {
        d.totalMarks = Number(d.totalMarks); d.passMarks = Number(d.passMarks);
        if (d.totalMarks <= 0) return 'Total marks must be more than 0.';
        if (d.passMarks < 0 || d.passMarks > d.totalMarks) return 'Pass marks must be between 0 and total marks.';
        if (id) { DB.update(T, id, d); UI.toast('Exam updated'); }
        else { DB.insert(T, d); UI.toast('Exam added'); }
        render(el, session); return null;
      }
    });
  }

  return { render };
})();