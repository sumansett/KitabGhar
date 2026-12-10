# 📖 KitabGhar — eBook Management System

A MERN-stack (MongoDB, Express, React, Node.js) platform to browse, buy, read and manage eBooks,
built from the project SRS. Light, paper-inspired design made for readers.

# Important Links:
1.**Author & Reader Panel** : https://kitabghar-frontend-peach.vercel.app

2.**Admin Panel** : https://kitab-ghar-virid.vercel.app

3.**Backend** : https://kitabghar-backend-wfli.onrender.com/

```
kitabghar/
├── .env                 ← ONE env file for everything (backend + frontend + admin)
├── backend/             ← Express + MongoDB REST API        → http://localhost:5000
├── frontend/            ← Readers & authors website (React)  → http://localhost:5173
└── admin/               ← Admin panel (React, own structure)→ http://localhost:5174
```

## 1. Requirements
* **Node.js 18+** (tested on Node 22)
* **MongoDB** running locally (`mongodb://127.0.0.1:27017`) — or paste a MongoDB Atlas URI into `MONGO_URI` in `.env`

## 2. Setup (3 commands)
```bash
npm run install:all     # installs root, backend, frontend and admin dependencies
npm run seed            # creates the admin account + demo books, readers and authors
npm run dev             # starts API (5000), website (5173) and admin (5174) together
```
Prefer separate terminals? `cd backend && npm run dev`, `cd frontend && npm run dev`, `cd admin && npm run dev`.

## 3. Demo logins (created by the seed script)
| Role   | Where                  | Email                    | Password     |
|--------|------------------------|--------------------------|--------------|
| Admin  | http://localhost:5174  | admin@kitabghar.com      | admin@123  |
| Reader | http://localhost:5173  | reader@kitabghar.com     | Reader@123   |
| Author | http://localhost:5173  | meera@kitabghar.com      | Author@123   |

Admin email/password come from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env`. **Change them and `JWT_SECRET` before going live.**

## 4. The single `.env`
All settings live in the root `.env` (a copy is in `.env.example`). The backend reads every key;
Vite (frontend/admin) is pointed at the same file and only exposes keys starting with `VITE_` to the browser,
so secrets such as `JWT_SECRET` never reach the browser. Change a port there and everything follows.

## 5. Features (mapped to the SRS)
**Readers / customers** — register & login (JWT, role-based) · search, filter, sort & pagination · book detail with free preview ·
simulated checkout · personal library with reading progress & sync across devices · built-in reader (themes, font size/type,
chapters, bookmarks, notes, text-to-speech, PDF viewer) · ratings & reviews (verified owners) · recommendations ·
notifications · order history · profile.

**Authors / publishers** — Author Studio: upload EPUB/PDF/MOBI + cover, or paste text for the built-in reader, set price,
edit/delete, track sales. New books wait for admin approval.

**Admin panel (separate app & port)** — dashboard (users, revenue, 7-day chart, top books, categories) · approve/reject/feature/delete
books · add books · manage users (role, enable/disable, delete) · all orders · audit log of admin actions.

**Security** — bcrypt password hashing, JWT auth, role checks on every protected route, admin-only login endpoint,
Helmet headers, CORS limited to the two front-end origins, upload type/size limits, book files are **not** public
(served only through an authenticated route to owners).

## 6. API quick reference
`POST /api/auth/register|login|admin-login` · `GET /api/books` · `GET /api/books/:id` · `POST /api/orders` ·
`GET /api/library` · `PUT /api/library/:bookId/progress` · `GET /api/admin/stats` … see `backend/routes/index.js`.

## 7. Notes & next steps
* Payment is **simulated** (`commerceController.createOrder`) — plug in Razorpay/Stripe there.
* Uploaded files live in `backend/uploads/` (covers public, book files private). For production use S3 + a CDN.
* A full "which file does what" map is in FILE_GUIDE.md.
* To reset demo data: `npm run seed` (wipes the database first).
