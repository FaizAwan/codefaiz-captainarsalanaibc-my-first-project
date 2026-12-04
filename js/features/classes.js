/* =========================================================
   classes.js – Classes: add, edit, delete, search.
   Teachers see only the classes they teach (read-only list).
   ========================================================= */
const Classes = (() => {
  const T = 'classes';

  function render(el, session) {
    const isAdmin = session && session.role === 'admin';
    const q = (el.dataset.q || '').toLowerCase();
    let rows = DB.list(T);
    if (session && session.role === 'teacher') rows = rows.filter(c => c.teacher === session.username);
    rows = rows.filter(c => !q || `${c.name} ${c.section} ${c.teacher}`.toLowerCase().includes(q));

    el.innerHTML = `
      <div class="page-head">
        <h2>${isAdmin ? 'Classes' : 'My Classes'}</h2>
        <div class="toolbar no-print">
          <input type="search" id="cls-search" placeholder="Search class or teacher…" value="${UI.esc(el.dataset.q || '')}" />
          ${isAdmin ? '<button class="btn btn-primary" id="cls-add">+ Add Class</button>' : ''}
        </div>
      </div>
      ${UI.table([
        { label: 'Class', key: 'name' },
        { label: 'Section', key: 'section' },
        { label: 'Teacher', key: 'teacher' },
        { label: 'Students', render: c => DB.list('students').filter(s => s.classId === c.id).length },
        { label: 'Monthly Fee', render: c => UI.money(c.monthlyFee) }
      ], rows, isAdmin ? c => `
        <button class="btn btn-sm btn-warn" data-edit="${c.id}">Edit</button>
        <button class="btn btn-sm btn-danger" data-del="${c.id}">Delete</button>` : null)}`;

    const search = el.querySelector('#cls-search');
    search.addEventListener('input', () => { el.dataset.q = search.value; render(el, session); el.querySelector('#cls-search').focus(); });
    if (isAdmin) {
      el.querySelector('#cls-add').onclick = () => openForm(el, session);
      el.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => openForm(el, session, b.dataset.edit));
      el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
        const id = b.dataset.del;
        if (DB.list('students').some(s => s.classId === id)) { UI.toast('Move or delete students in this class first'); return; }
        if (!UI.confirm('Delete this class?')) return;
        DB.remove(T, id); UI.toast('Class deleted'); render(el, session);
      });
    }
  }

  function openForm(el, session, id) {
    const existing = id ? DB.get(T, id) : {};
    const teachers = DB.all().users.filter(u => u.role === 'teacher')
      .map(u => ({ value: u.username, label: u.username }));
    UI.openForm({
      title: id ? 'Edit Class' : 'New Class',
      fields: [
        { name: 'name', label: 'Class Name', required: true },
        { name: 'section', label: 'Section', required: true },
        { name: 'teacher', label: 'Class Teacher', type: 'select', options: teachers },
        { name: 'monthlyFee', label: 'Monthly Fee (PKR)', type: 'number', min: 0, required: true }
      ],
      values: existing,
      onSubmit: (d) => {
        if (!d.name.trim()) return 'Class name is required.';
        if (Number(d.monthlyFee) < 0) return 'Fee cannot be negative.';
        d.monthlyFee = Number(d.monthlyFee);
        if (id) { DB.update(T, id, d); UI.toast('Class updated'); }
        else { DB.insert(T, d); UI.toast('Class added'); }
        render(el, session); return null;
      }
    });
  }

  return { render };
})();