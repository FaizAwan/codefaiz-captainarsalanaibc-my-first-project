/* =========================================================
   auth.js – Login, roles, and SAFE password storage.
   Passwords are never stored in plain text:
   - a random SALT per user
   - SHA-256 (Web Crypto API) over salt + password, repeated
     5000 times ("key stretching" slows down brute force)
   NOTE: For a real school, hash on a server with bcrypt/argon2.
   ========================================================= */
const Auth = (() => {
  const SESSION_KEY = 'educore_session';
  const ITERATIONS = 5000;

  const toHex = (buf) => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  const randomSalt = () => toHex(crypto.getRandomValues(new Uint8Array(16)));

  async function hash(password, salt) {
    const enc = new TextEncoder();
    let text = salt + password;
    for (let i = 0; i < ITERATIONS; i++) {
      const digest = await crypto.subtle.digest('SHA-256', enc.encode(text));
      text = salt + toHex(digest);
    }
    return text.slice(salt.length);
  }

  async function makeUser(username, password, role, linkId) {
    const salt = randomSalt();
    return { username, role, linkId, salt, hash: await hash(password, salt) };
  }

  // Create demo accounts on first run only
  async function ensureAccounts() {
    const data = DB.all();
    if (data.users && data.users.length) return;
    const users = [
      await makeUser('admin', 'admin123', 'admin', null),
      await makeUser('teacher1', 'teacher123', 'teacher', null),
      await makeUser('stu001', 'student123', 'student', 'S1'),
      await makeUser('stu002', 'student123', 'student', 'S2'),
      await makeUser('stu003', 'student123', 'student', 'S3'),
      await makeUser('par001', 'parent123', 'parent', 'S1'),
      await makeUser('par002', 'parent123', 'parent', 'S2')
    ];
    DB.setUsers(users);
  }

  async function login(username, password, role) {
    const user = DB.all().users.find(u => u.username === username && u.role === role);
    if (!user) return { ok: false, msg: 'Wrong username, password or role.' };
    const h = await hash(password, user.salt);
    if (h !== user.hash) return { ok: false, msg: 'Wrong username, password or role.' };
    const session = { username: user.username, role: user.role, linkId: user.linkId, at: Date.now() };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return { ok: true, session };
  }

  function current() {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  }
  function logout() { sessionStorage.removeItem(SESSION_KEY); }

  return { login, logout, current, ensureAccounts, hash };
})();