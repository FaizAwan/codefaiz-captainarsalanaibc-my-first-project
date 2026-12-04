/* =========================================================
   fees.js – Fees & challans: create challan, record payment,
   edit, delete, search, and print a challan.
   Rules:  Balance = Amount − Paid     (never below 0)
           Status  = Paid / Partial / Unpaid
   ========================================================= */
const Fees = (() => {
  const T = 'fees';

  function status(f) {
    if (f.paid >= f.amount) return ['Paid', 'ok'];
    if (f.paid > 0) return ['Partial', 'mid'];
    return ['Unpaid', 'bad'];
  }
  const balance = (f) => Math.max(0, f.amount - f.paid);

  function visible(session) {
    const all = DB.list(T);
    if (session.role === 'student' || session.role === 'parent') return all.filter(f => f.studentId === session.linkId);
    return all;
  }

  function render(el, session) {
    const canEdit = session.role === 'admin';
    const q = (el.dataset.q || '').toLowerCase();
    const rows = visible(session)
      .filter(f => {
        const st = DB.get('students', f.studentId) || {};
        return !q || [f.challanNo, f.month, st.name, st.admNo, status(f)[0]].some(v => String(v).toLowerCase().includes(q));
      })
      .sort((a, b) => b.month.localeCompare(a.month));

    const totalAmt = rows.reduce((s, f) => s + f.amount, 0);
    const totalPaid = rows.reduce((s, f) => s + f.paid, 0);
    const totalBal = rows.reduce((s, f) => s + balance(f), 0);

    el.innerHTML = `
      <div class="page-head">
        <h2>Fees & Challans</h2>
        <div class="toolbar no-print">
          <input type="search" id="fee-search" placeholder="Search challan, student, status…" value="${UI.esc(el.dataset.q || '')}" />
          ${canEdit ? '<button class="btn btn-primary" id="fee-add">+ New Challan</button>' : ''}
        </div>
      </div>
      <div class="stats">
        <div class="stat"><div class="label">Total Billed</div><div class="value">${UI.money(totalAmt)}</div></div>
        <div class="stat green"><div class="label">Total Paid</div><div class="value">${UI.money(totalPaid)}</div></div>
        <div class="stat red"><div class="label">Balance Due</div><div class="value">${UI.money(totalBal)}</div></div>
      </div>
      ${UI.table([
        { label: 'Challan', key: 'challanNo' },
        { label: 'Student', render: f => UI.esc((DB.get('students', f.studentId) || {}).name || '-') },
        { label: 'Month', key: 'month' },
        { label: 'Title', key: 'title' },
        { label: 'Amount', render: f => UI.money(f.amount) },
        { label: 'Paid', render: f => UI.money(f.paid) },
        { label: 'Balance', render: f => UI.money(balance(f)) },
        { label: 'Status', render: f => `<span class="badge ${status(f)[1]}">${status(f)[0]}</span>` }
      ], rows, f => `
        <button class="btn btn-sm btn-info" data-print="${f.id}">Challan</button>
        ${canEdit ? `<button class="btn btn-sm btn-success" data-pay="${f.id}">Pay</button>
        <button class="btn btn-sm btn-warn" data-edit="${f.id}">Edit</button>
        <button class="btn btn-sm btn-danger" data-del="${f.id}">Delete</button>` : ''}`)}`;

    const search = el.querySelector('#fee-search');
    search.addEventListener('input', () => { el.dataset.q = search.value; render(el, session); el.querySelector('#fee-search').focus(); });
    if (canEdit) el.querySelector('#fee-add').onclick = () => openForm(el, session);
    el.querySelectorAll('[data-print]').forEach(b => b.onclick = () => printChallan(b.dataset.print));
    if (canEdit) {
      el.querySelectorAll('[data-pay]').forEach(b => b.onclick = () => pay(el, session, b.dataset.pay));
      el.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => openForm(el, session, b.dataset.edit));
      el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
        if (!UI.confirm('Delete this challan?')) return;
        DB.remove(T, b.dataset.del); UI.toast('Challan deleted'); render(el, session);
      });
    }
  }

  function nextChallanNo() {
    const nums = DB.list(T).map(f => parseInt(String(f.challanNo).replace(/\D/g, ''), 10) || 0);
    return 'CH-' + String((nums.length ? Math.max(...nums) : 0) + 1).padStart(4, '0');
  }

  function openForm(el, session, id) {
    const existing = id ? DB.get(T, id) : { challanNo: nextChallanNo(), paid: 0, title: 'Tuition' };
    const students = DB.list('students').map(s => ({ value: s.id, label: `${s.name} (${s.admNo})` }));
    UI.openForm({
      title: id ? 'Edit Challan' : 'New Challan',
      fields: [
        { name: 'challanNo', label: 'Challan No', required: true },
        { name: 'studentId', label: 'Student', type: 'select', options: students, required: true, full: true },
        { name: 'month', label: 'Month', type: 'month', required: true },
        { name: 'title', label: 'Fee Title', required: true },
        { name: 'amount', label: 'Amount (PKR)', type: 'number', min: 0, step: '1', required: true },
        { name: 'paid', label: 'Paid (PKR)', type: 'number', min: 0, step: '1', required: true },
        { name: 'dueDate', label: 'Due Date', type: 'date', required: true }
      ],
      values: existing,
      onSubmit: (d) => {
        d.amount = Number(d.amount); d.paid = Number(d.paid);
        if (d.amount < 0 || d.paid < 0) return 'Amounts cannot be negative.';
        if (d.paid > d.amount) return 'Paid amount cannot be more than the challan amount.';
        const dup = DB.list(T).find(f => f.challanNo === d.challanNo && f.id !== id);
        if (dup) return 'Challan number already exists.';
        if (id) { DB.update(T, id, d); UI.toast('Challan updated'); }
        else { DB.insert(T, d); UI.toast('Challan created'); }
        render(el, session); return null;
      }
    });
  }

  function pay(el, session, id) {
    const f = DB.get(T, id);
    UI.openForm({
      title: `Record payment – ${f.challanNo} (Balance ${UI.money(balance(f))})`,
      fields: [{ name: 'amount', label: 'Amount received (PKR)', type: 'number', min: 1, step: '1', required: true }],
      values: { amount: balance(f) },
      onSubmit: (d) => {
        const amt = Number(d.amount);
        if (!amt || amt <= 0) return 'Enter a valid amount.';
        if (amt > balance(f)) return 'Amount is more than the balance due.';
        DB.update(T, id, { paid: f.paid + amt });
        UI.toast('Payment recorded'); render(el, session); return null;
      }
    });
  }

  function printChallan(id) {
    const f = DB.get(T, id);
    const st = DB.get('students', f.studentId) || {};
    const cls = DB.get('classes', st.classId) || {};
    const w = window.open('', '_blank');
    w.document.write(`<html><head><title>Challan ${f.challanNo}</title>
      <link rel="stylesheet" href="css/style.css"></head><body style="padding:20px">
      <div class="doc"><h2>EduCore School – Fee Challan</h2>
      <div class="head-row"><div><b>Challan No:</b> ${UI.esc(f.challanNo)}<br><b>Month:</b> ${UI.esc(f.month)}<br><b>Due Date:</b> ${UI.esc(f.dueDate)}</div>
      <div><b>Student:</b> ${UI.esc(st.name)}<br><b>Adm No:</b> ${UI.esc(st.admNo)}<br><b>Class:</b> ${UI.esc(cls.name || '')} ${UI.esc(cls.section || '')}</div></div>
      <table><tr><th>Description</th><th>Amount</th></tr>
      <tr><td>${UI.esc(f.title)}</td><td>${UI.money(f.amount)}</td></tr>
      <tr><td>Paid</td><td>${UI.money(f.paid)}</td></tr>
      <tr class="total-row"><td>Balance Due</td><td>${UI.money(balance(f))}</td></tr></table>
      <p class="note">Status: ${status(f)[0]}</p></div>
      <script>window.onload=()=>window.print()<\/script></body></html>`);
    w.document.close();
  }

  return { render, balance, status };
})();