# EduCore – School Management System (beginner guide)

## What is inside
- `index.html` – the single page. Shows the 3D login screen, then the landing page, then the app.
- `css/style.css` – all the styling (responsive, mobile-friendly).
- `js/db.js` – the data store. Keeps 6 tables (students, classes, attendance, fees, exams, results) in your browser's localStorage. No database server is used.
- `js/auth.js` – login and safe password hashing (salt + SHA-256 repeated 5000 times).
- `js/background.js` – the Three.js animated 3D background on the login page.
- `js/landing.js` – the page shown right after login, with quick-access cards for your role.
- `js/ui.js` – shared helpers (forms, tables, toasts, money, percent, grades).
- `js/app.js` – controller: login, role-based menus, and routing (`#/students`, etc.).
- `js/features/*.js` – one file per feature (dashboard, admissions, classes, attendance, fees, exams, results, reports).

## How to run (2 steps)
1. Keep the folder structure above and open `index.html` in a browser (or use the live preview).
2. Log in with a demo account. Three.js loads from a CDN, so you need internet for the 3D background.

No MySQL, PHP, Node.js, or any server setup is required.

## Where the data is stored
All records are saved in your browser's localStorage under one key (`educore_v1`). This means:
- Data stays on your computer, in the browser you used.
- Each browser and each device has its own separate copy of the data.
- Clearing the browser's site data erases everything.
- Logins are kept in sessionStorage, so closing the tab logs you out.

## Demo accounts
| Role    | Username | Password   |
|---------|----------|------------|
| Admin   | admin    | admin123   |
| Teacher | teacher1 | teacher123 |
| Student | stu001   | student123 |
| Parent  | par001   | parent123  |

## What each role can see
- **Admin**: everything (admissions, classes, attendance, fees, exams, results, reports).
- **Teacher**: only their own classes, their attendance, exams and marks.
- **Student**: only their own attendance, fees and result card.
- **Parent**: only their child's attendance, fees and result card.

## Key formulas (so you can check the numbers)
- **Fee balance** = Amount − Paid (never below 0). Total due = sum of all balances.
- **Attendance %** = (Present + Late) ÷ Total days × 100.
- **Exam %** = Marks obtained ÷ Total marks × 100. **Pass** = marks ≥ pass marks.
- **Grade**: A+ (90+), A (80+), B (70+), C (60+), D (50+), F (below 50).

## Password safety
Passwords are never saved as plain text. Each user gets a random salt, and the password is hashed with SHA-256 five thousand times. Passwords are checked by re-hashing what you type.

## Printing
Each feature has a print button: fee challans, the fee report, attendance report, result report, school summary and result cards. The browser print dialog opens; choose "Save as PDF" to keep a copy.

## Resetting the demo data
Open the browser console (F12) and run `localStorage.clear()`, then reload.

## Notes for learners
- This is a front-end project. It is a good way to learn HTML, CSS, JavaScript, and Three.js.
- Because data lives in the browser, it is fine for learning and demos but not for a real school with many users. A real deployment would need a server and a database, which is a separate project.