/* =========================================================
   students.js – Admissions: add, edit, delete, search students.
   ========================================================= */
const Students = (() => {
  const T = 'students';

  function classOptions() {
    return DB.list('classes').map(c => ({ value: c.id, label: `${c.name} - ${c.section}` }));
  }

  function fields() {
    return [
      { name: 'admNo', label: 'Admission No', required: true },
      { name: 'name', label: 'Full Name', required: true },
      { name: 'gender', label: 'Gender', type: 'select', options: [{ value: 'Male', label: 'Male' }, { value: 'Female', label: 'Female' }] },
      { name: 'dob', label: 'Date of Birth', type: 'date' },
      { name: 'classId', label: 'Class', type: 'select', options: classOptions(), required: true },
      { name: 'parentName', label: 'Parent Name', required: true },
      { name: 'phone', label: 'Phone' },
      { name: 'address', label: 'Address', full: true },
      { name: 'status', label: 'Status', type: 'select', options: [{ value: 'Active', label: 'Active' }, { value: 'Left', label: 'Left' }] },
      { name: 'username', label: 'Login username (for student)', required: true, full: true }
    ];
  }

  function render(el) {
    const q = (el.dataset.q || '').toLowerCase();
    const rows = DB.list(T).filter(s =>
      !q || [s.name, s.admNo, s.parentName, s.phone].some(v => String(v).toLowerCase().includes(q)));
    el.innerHTML = `
      <div class="page-head">
        <h2>Admissions (Students)</h2>
        <div class="toolbar no-print">
          <input type="search" id="stu-search" placeholder="Search name, admission no, parent…" value="${UI.esc(el.dataset.q || '')}" />
          <button class="btn btn-primary" id="stu-add">+ Add Student</button>
        </div>
      </div>
      ${UI.table([
        { label: 'Adm No', key: 'admNo' },
        { label: 'Name', key: 'name' },
        { label: 'Class', render: s => { const c = DB.get('classes', s.classId); return c ? `${UI.esc(c.name)} ${UI.esc(c.section)}` : '-'; } },
        { label: 'Parent', key: 'parentName' },
        { label: 'Phone', key: 'phone' },
        { label: 'Status', render: s => `<span class="badge ${s.status === 'Active' ? 'ok' : 'bad'}">${UI.esc(s.status)}</span>` }
      ], rows, s => `
        <button class="btn btn-sm btn-warn" data-edit="${s.id}">Edit</button>
        <button class="btn btn-sm btn-danger" data-del="${s.id}">Delete</button>`)}`;

    const search = el.querySelector('#stu-search');
    search.addEventListener('input', () => { el.dataset.q = search.value; render(el); el.querySelector('#stu-search').focus(); });
    el.querySelector('#stu-add').onclick = () => openForm(el);
    el.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => openForm(el, b.dataset.edit));
    el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
      if (!UI.confirm('Delete this student and their attendance, fees and results?')) return;
      const id = b.dataset.del;
      ['attendance', 'fees', 'results'].forEach(t => DB.list(t).filter(r => r.studentId === id).forEach(r => DB.remove(t, r.id)));
      DB.remove(T, id); UI.toast('Student deleted'); render(el);
    });
  }

  function openForm(el, id) {
    const existing = id ? DB.get(T, id) : {};
    const existingUser = DB.all().users.find(u => u.linkId === id && u.role === 'student');
    UI.openForm({
      title: id ? 'Edit Student' : 'New Admission',
      fields: fields(),
      values: { ...existing, username: existing.username || '' },
      onSubmit: async (data) => {
        if (!data.name.trim()) return 'Name is required.';
        const dup = DB.list(T).find(s => s.admNo === data.admNo && s.id !== id);
        if (dup) return 'Admission number already exists.';
        if (!id && DB.all().users.some(u => u.username === data.username)) return 'Username already taken.';
        if (id) {
          DB.update(T, id, data);
          UI.toast('Student updated');
        } else {
          const rec = DB.insert(T, data);
          // Create a student login with a hashed password (default: student + admNo)
          const users = DB.all().users.slice();
          users.push({ username: data.username, role: 'student', linkId: rec.id, ...(await makeUser(data.username, 'student123')) });
          DB.setUsers(users);
          UI.toast('Student admitted. Default password: student123');
        }
        render(el); return null;
      }
    });
  }

  async function makeUser(username, password) {
    const salt = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
    return { salt, hash: await Auth.hash(password, salt) };
  }

  return { render: (el) => render(el) };
})();