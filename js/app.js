/* =========================================================
   app.js – Controller: login page -> landing page -> app shell,
   role-based navigation, and a tiny hash router (#/students ...).
   ========================================================= */
const App = (() => {
  const ROUTES = {
    admin: [
      ['dashboard', '📊 Dashboard'], ['admissions', '📝 Admissions'], ['classes', '🏫 Classes'],
      ['attendance', '✅ Attendance'], ['fees', '💰 Fees & Challans'], ['exams', '📚 Exams'],
      ['results', '🏅 Results'], ['reports', '🖨️ Reports']
    ],
    teacher: [
      ['dashboard', '📊 Dashboard'], ['classes', '🏫 My Classes'], ['attendance', '✅ Attendance'],
      ['exams', '📚 Exams'], ['results', '🏅 Results'], ['reports', '🖨️ Reports']
    ],
    student: [
      ['dashboard', '📊 My Dashboard'], ['attendance', '✅ My Attendance'],
      ['fees', '💰 My Fees'], ['results', '🏅 My Result Card']
    ],
    parent: [
      ['dashboard', '📊 Child Dashboard'], ['attendance', '✅ Attendance'],
      ['fees', '💰 Fees'], ['results', '🏅 Result Card']
    ]
  };

  const FEATURES = {
    dashboard: () => Dashboard,
    admissions: () => Students,
    classes: () => Classes,
    attendance: () => Attendance,
    fees: () => Fees,
    exams: () => Exams,
    results: () => Results,
    reports: () => Reports
  };

  const TITLES = Object.fromEntries(
    Object.values(ROUTES).flat().map(([k, v]) => [k, v.replace(/^\S+\s/, '')])
  );

  let session = null;
  let ready = false;   // true once demo accounts are created

  const $ = (id) => document.getElementById(id);

  // ---------- Screens ----------
  function hideAll() {
    $('login-screen').classList.add('hidden');
    $('home-screen').classList.add('hidden');
    $('app').classList.add('hidden');
  }

  function showLoginPage() {
    hideAll();
    $('login-screen').classList.remove('hidden');
    $('login-error').textContent = '';
    Background.init();                 // starts the 3D background (safe to call again)
  }

  // Step 2: landing page after login
  function showHomePage() {
    hideAll();
    Background.stop();
    Landing.render(session);
    Landing.show();
  }

  // Step 3: main app (called from landing page buttons)
  function openApp() {
    hideAll();
    $('app').classList.remove('hidden');
    buildNav();
    $('topbar-user').textContent = `${session.username} (${session.role})`;
    if (!location.hash || location.hash === '#') location.hash = '#/dashboard';
    route();
  }

  function allowed(page) {
    return session && ROUTES[session.role].some(([k]) => k === page);
  }

  function buildNav() {
    $('nav').innerHTML = ROUTES[session.role]
      .map(([k, label]) => `<a href="#/${k}" data-page="${k}">${label}</a>`).join('');
  }

  function route() {
    if (!session) return showLoginPage();
    if (!$('app').classList.contains('hidden') === false) return;  // app not open yet
    const page = location.hash.replace('#/', '') || 'dashboard';
    const target = allowed(page) ? page : 'dashboard';
    document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('active', a.dataset.page === target));
    $('page-title').textContent = TITLES[target] || 'Dashboard';
    try {
      FEATURES[target]().render($('view'), session);
    } catch (err) {
      console.error(err);
      $('view').innerHTML = `<div class="card"><b>Something went wrong.</b><p class="note">${UI.esc(err.message)}</p></div>`;
    }
    closeMenu();
  }

  function closeMenu() {
    $('sidebar').classList.remove('open');
    $('overlay').classList.remove('show');
  }

  // ---------- Login ----------
  async function handleLogin(e) {
    e.preventDefault();
    const errorBox = $('login-error');
    const btn = $('login-btn');
    const role = $('login-role').value;
    const user = $('login-user').value.trim();
    const pass = $('login-pass').value;

    errorBox.textContent = '';
    if (!user || !pass) { errorBox.textContent = 'Please enter username and password.'; return; }

    btn.disabled = true; btn.textContent = 'Signing in…';
    try {
      if (!ready) { await Auth.ensureAccounts(); ready = true; }
      const res = await Auth.login(user, pass, role);
      if (!res.ok) { errorBox.textContent = res.msg; return; }
      session = res.session;
      $('login-pass').value = '';
      showHomePage();                  // go to landing page first
    } catch (err) {
      console.error(err);
      errorBox.textContent = 'Login failed: ' + err.message;
    } finally {
      btn.disabled = false; btn.textContent = 'Sign in';
    }
  }

  function logout() {
    Auth.logout();
    session = null;
    history.replaceState(null, '', location.pathname);
    showLoginPage();
  }

  // ---------- Init ----------
  async function init() {
    $('login-form').addEventListener('submit', handleLogin);
    $('logout-btn').addEventListener('click', logout);
    $('home-logout').addEventListener('click', logout);
    $('menu-btn').addEventListener('click', () => {
      $('sidebar').classList.toggle('open');
      $('overlay').classList.toggle('show');
    });
    $('overlay').addEventListener('click', closeMenu);
    window.addEventListener('hashchange', () => {
      if (session && !$('app').classList.contains('hidden')) route();
    });

    // Prepare demo accounts once, then decide which page to show
    try { await Auth.ensureAccounts(); ready = true; } catch (err) { console.error(err); }

    const saved = Auth.current();
    if (saved) { session = saved; showHomePage(); }
    else showLoginPage();
  }

  return { init, openApp };
})();

document.addEventListener('DOMContentLoaded', App.init);