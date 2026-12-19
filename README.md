# Nyakiambi Secondary System

Independent React + Express + PostgreSQL school-management application.

## Modules
- Students: name, admission, class, stream, fee balance, entry/completion years, parent phone, curriculum.
- Population by class and North/South stream.
- CBC and 8-4-4 subjects, examination marks, class/stream averages and printable individual reports.
- Roles: Super Admin, Principal, Deputy Principal, Accounts Officer, Teacher.
- Super Admin staff invitations, role changes and account deactivation.
- Certificate register and printable certificate records.
- Accounts payment ledger; recording a payment automatically reduces fee balance.
- Initial school structure: Form 4, Grade 11 and Grade 10 (2027 intake), each North and South.

## Local setup
Requires Node 20+ and PostgreSQL 15+.
1. `cd backend && cp .env.example .env`
2. Set DATABASE_URL, JWT_SECRET (32+ random chars), SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD (12+ chars).
3. `npm install && npm run db:init && npm run seed:admin && npm run dev`
4. In another terminal: `cd frontend && cp .env.example .env && npm install && npm run dev`
5. Open the Vite local URL.

## Render backend
Create a Web Service from this repository; root directory `backend`, build `npm install`, start `npm start`. Set DATABASE_URL, JWT_SECRET, FRONTEND_ORIGIN, SUPER_ADMIN_EMAIL, SUPER_ADMIN_PASSWORD. Run `npm run db:init` once and `npm run seed:admin` once from Render Shell. Verify `/health`.

## Vercel frontend
Import repository; root directory `frontend`; build `npm run build`; output `dist`. Set `VITE_API_BASE_URL` to the Render service URL. Set Render FRONTEND_ORIGIN to the exact Vercel origin.

## Important
This is an independent implementation, not an exact export of AppDeploy's private source. AppDeploy live records, credentials and secrets are not included. Export/import existing student, mark, staff, certificate and payment data before production cutover. Never commit `.env` files. Set up database backups.
