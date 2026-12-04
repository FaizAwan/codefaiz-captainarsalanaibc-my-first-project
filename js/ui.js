/* =========================================================
   ui.js – Shared helpers: toast, modal, table, escape HTML,
   money & percent formatting, grade logic.
   ========================================================= */
const UI = {
  esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  },
  money(n) { return 'PKR ' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 }); },
  pct(n) { return (Math.round(n * 10) / 10).toFixed(1) + '%'; },
  today() { return new Date().toISOString().slice(0, 10); },

  toast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(this._tt);
    this._tt = setTimeout(() => t.classList.remove('show'), 2400);
  },

  // Open a modal with a form. fields: [{name,label,type,options,required,full}]
  openForm({ title, fields, values = {}, onSubmit }) {
    const back = document.createElement('div');
    back.className = 'modal-back';
    const inputs = fields.map(f => {
      const v = values[f.name] ?? f.default ?? '';
      let input;
      if (f.type === 'select') {
        input = `<select name="${f.name}" ${f.required ? 'required' : ''}>
          ${f.options.map(o => `<option value="${UI.esc(o.value)}" ${String(o.value) === String(v) ? 'selected' : ''}>${UI.esc(o.label)}</option>`).join('')}
        </select>`;
      } else if (f.type === 'textarea') {
        input = `<textarea name="${f.name}" rows="2">${UI.esc(v)}</textarea>`;
      } else {
        input = `<input name="${f.name}" type="${f.type || 'text'}" value="${UI.esc(v)}" ${f.required ? 'required' : ''} ${f.step ? `step="${f.step}"` : ''} ${f.min !== undefined ? `min="${f.min}"` : ''} ${f.max !== undefined ? `max="${f.max}"` : ''} />`;
      }
      return `<label class="${f.full ? 'full' : ''}">${UI.esc(f.label)}${input}</label>`;
    }).join('');
    back.innerHTML = `
      <div class="modal">
        <h3>${UI.esc(title)}</h3>
        <form>
          <div class="form-grid">${inputs}</div>
          <p class="error" style="color:#ef4444;margin:8px 0 0"></p>
          <div class="modal-actions">
            <button type="button" class="btn btn-light" data-cancel>Cancel</button>
            <button type="submit" class="btn btn-primary">Save</button>
          </div>
        </form>
      </div>`;
    document.body.appendChild(back);
    const form = back.querySelector('form');
    back.querySelector('[data-cancel]').onclick = () => back.remove();
    form.onsubmit = (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(form).entries());
      const err = onSubmit(fd);
      if (err) { back.querySelector('.error').textContent = err; return; }
      back.remove();
    };
  },

  confirm(msg) { return window.confirm(msg); },

  // Build a table. cols: [{key,label,render?}], rows, actions(row)->html
  table(cols, rows, actions) {
    if (!rows.length) return `<div class="table-wrap"><div class="empty">No records found.</div></div>`;
    return `<div class="table-wrap"><table>
      <thead><tr>${cols.map(c => `<th>${c.label}</th>`).join('')}${actions ? '<th>Actions</th>' : ''}</tr></thead>
      <tbody>${rows.map(r => `<tr>
        ${cols.map(c => `<td>${c.render ? c.render(r) : UI.esc(r[c.key])}</td>`).join('')}
        ${actions ? `<td class="actions">${actions(r)}</td>` : ''}
      </tr>`).join('')}</tbody></table></div>`;
  },

  // Grade from percentage
  grade(p) {
    if (p >= 90) return 'A+';
    if (p >= 80) return 'A';
    if (p >= 70) return 'B';
    if (p >= 60) return 'C';
    if (p >= 50) return 'D';
    return 'F';
  }
};