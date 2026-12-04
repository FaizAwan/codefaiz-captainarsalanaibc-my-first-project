/* =========================================================
   landing.js – The page shown RIGHT AFTER login.
   It greets the user, shows their role info and quick-access
   cards that match what that role is allowed to use.
   Clicking "Open Dashboard" goes to the main app.
   ========================================================= */
const Landing = (() => {
  // Quick-access cards per role (page key must exist in app.js ROUTES)
  const QUICK = {
    admin: [
      { page: 'admissions', icon: '📝', title: 'Admissions', text: 'Add and manage students' },
      { page: 'classes', icon: '🏫', title: 'Classes', text: 'Create and edit classes' },
      { page: 'attendance', icon: '✅', title: 'Attendance', text: 'Mark daily attendance' },
      { page: 'fees', icon: '💰', title: 'Fees & Challans', text: 'Billing and payments' },
      { page: 'exams', icon: '📚', title: 'Exams', text: 'Set up exams' },
      { page: 'results', icon: '🏅', title: 'Results', text: 'Enter marks and cards' },
      { page: 'reports', icon: '🖨️', title: 'Reports', text: 'Print school reports' }
    ],
    teacher: [
      { page: 'classes', icon: '🏫', title: 'My Classes', text: 'Students in your classes' },
      { page: 'attendance', icon: '✅', title: 'Attendance', text: 'Mark attendance' },
      { page: 'exams', icon: '📚', title: 'Exams', text: 'Your exams' },
      { page: 'results', icon: '🏅', title: 'Results', text: 'Enter marks' },
      { page: 'reports', icon: '🖨️', title: 'Reports', text: 'Print reports' }
    ],
    student: [
      { page: 'attendance', icon: '✅', title: 'My Attendance', text: 'See your attendance %' },
      { page: 'fees', icon: '💰', title: 'My Fees', text: 'View challans and dues' },
      { page: 'results', icon: '🏅', title: 'My Result Card', text: 'View your marks' }
    ],
    parent: [
      { page: 'attendance', icon: '✅', title: 'Attendance', text: "Your child's attendance" },
      { page: 'fees', icon: '💰', title: 'Fees', text: 'Pay and check dues' },
      { page: 'results', icon: '🏅', title: 'Result Card', text: "Your child's marks" }
    ]
  };

  const ROLE_LABEL = { admin: 'Administrator', teacher: 'Teacher', student: 'Student', parent: 'Parent' };

  const $ = (id) => document.getElementById(id);

  // Find the student linked to this session (for student/parent)
  function linkedStudent(session) {
    return session.linkId ? DB.get('students', session.linkId) : null;
  }

  // Name to show in the greeting
  function displayName(session) {
    if (session.role === 'student') {
      const st = linkedStudent(session);
      return st ? st.name : session.username;
    }
    if (session.role === 'parent') {
      const st = linkedStudent(session);
      return st ? st.parentName : session.username;
    }
    if (session.role === 'teacher') return session.username;
    return 'Administrator';
  }

  // Small info boxes (role-specific)
  function infoItems(session) {
    const items = [{ label: 'Role', value: ROLE_LABEL[session.role] }, { label: 'Username', value: session.username }];
    if (session.role === 'student' || session.role === 'parent') {
      const st = linkedStudent(session);
      if (st) {
        const cls = DB.get('classes', st.classId) || {};
        items.push({ label: 'Student', value: st.name });
        items.push({ label: 'Class', value: `${cls.name || '-'} ${cls.section || ''}` });
      }
    }
    if (session.role === 'teacher') {
      const mine = DB.list('classes').filter(c => c.teacher === session.username);
      items.push({ label: 'My classes', value: String(mine.length) });
    }
    if (session.role === 'admin') {
      items.push({ label: 'Students', value: String(DB.list('students').length) });
      items.push({ label: 'Classes', value: String(DB.list('classes').length) });
    }
    return items;
  }

  // Called by app.js after a successful login
  function render(session) {
    const name = displayName(session);
    $('home-avatar').textContent = name.charAt(0).toUpperCase();
    $('home-kicker').textContent = new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 17 ? 'Good afternoon' : 'Good evening';
    $('home-title').textContent = name;
    $('home-sub').textContent = `You are logged in as ${ROLE_LABEL[session.role]}. Today is ${UI.today()}.`;

    $('home-info').innerHTML = infoItems(session).map(i => `
      <div class="home-info-item">
        <span class="label">${UI.esc(i.label)}</span>
        <span class="value">${UI.esc(i.value)}</span>
      </div>`).join('');

    $('home-grid').innerHTML = (QUICK[session.role] || []).map(q => `
      <button class="home-tile" data-page="${q.page}">
        <span class="home-tile-icon">${q.icon}</span>
        <span class="home-tile-title">${UI.esc(q.title)}</span>
        <span class="home-tile-text">${UI.esc(q.text)}</span>
      </button>`).join('');

    // Quick tiles and the main button both open the app on that page
    $('home-grid').querySelectorAll('[data-page]').forEach(btn => {
      btn.onclick = () => open(btn.dataset.page);
    });
    $('home-open').onclick = () => open('dashboard');
  }

  // Ask app.js to open the main app on a given page
  function open(page) {
    location.hash = '#/' + page;
    App.openApp();
  }

  function show() { $('home-screen').classList.remove('hidden'); }
  function hide() { $('home-screen').classList.add('hidden'); }

  return { render, show, hide };
})();