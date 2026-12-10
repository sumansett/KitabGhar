# 📂 KitabGhar — File Guide ("what to edit where")

Every file is named after its job. Find the thing you want to change in the **Quick finder** first, then see the full tree below.

---

## 🔎 Quick finder — "I want to change…"

| I want to change… | Open this file |
|---|---|
| Ports, database, JWT secret, admin login, API URLs | `.env` (root) |
| Website colours / fonts / spacing (readers' site) | `frontend/src/index.css` (top `:root` block = colours) |
| Admin panel colours / layout | `admin/src/styles/admin.css` (top `:root` block) |
| Site name, currency symbol | `.env` → `VITE_APP_NAME`, `VITE_CURRENCY` |
| Top menu (links, search, bell, avatar menu) | `frontend/src/components/Navbar.jsx` |
| Footer | `frontend/src/components/Footer.jsx` |
| Home page (hero text, shelves, categories) | `frontend/src/pages/HomePage.jsx` |
| Search / filter / sort page | `frontend/src/pages/BrowsePage.jsx` |
| Single book page, buy button, reviews, preview | `frontend/src/pages/BookDetailPage.jsx` |
| Book card shown in grids | `frontend/src/components/BookCard.jsx` |
| Auto-generated book cover design | `frontend/src/components/BookCover.jsx` |
| The reading screen (themes, font size, bookmarks, notes, text-to-speech) | `frontend/src/pages/ReaderPage.jsx` |
| Reader screen styling | `frontend/src/index.css` (section "Reader") |
| Login page / Register page | `frontend/src/pages/LoginPage.jsx` / `RegisterPage.jsx` |
| My Library page | `frontend/src/pages/LibraryPage.jsx` |
| Author upload form | `frontend/src/pages/BookFormPage.jsx` |
| Author dashboard (my books, sales) | `frontend/src/pages/AuthorStudioPage.jsx` |
| Checkout / payment logic | `backend/controllers/orderController.js` (`createOrder`) |
| Book search, filters, upload, approval flow | `backend/controllers/bookController.js` |
| Reading progress, bookmarks, notes | `backend/controllers/libraryController.js` |
| Reviews & rating calculation | `backend/controllers/reviewController.js` |
| Admin statistics / user & book management | `backend/controllers/adminController.js` |
| Allowed upload types & max size | `backend/middleware/upload.js` (+ `MAX_FILE_SIZE_MB` in `.env`) |
| Add / change an API URL | `backend/routes/<area>Routes.js` |
| Demo data (books, users) | `backend/seed.js` |
| Admin panel pages | `admin/src/features/<feature>/` |

---

## 🌳 Full folder tree

```
kitabghar/
├── .env                     ← THE ONLY env file (ports, DB, secrets, URLs)
├── .env.example             ← copy of .env to share safely
├── package.json             ← root helper scripts: install:all, seed, dev
├── README.md                ← setup & run instructions
├── FILE_GUIDE.md            ← this file
│
├── backend/                 ═══ API server (Express + MongoDB) — port 5000 ═══
│   ├── server.js            Starts the app: security, CORS, routes, error handling, DB connect
│   ├── seed.js              `npm run seed` → creates admin, authors, readers, demo books/orders/reviews
│   ├── package.json
│   ├── config/
│   │   ├── env.js           Reads the root .env and exposes settings to the backend
│   │   └── db.js            Connects to MongoDB
│   ├── models/              Database tables (collections)
│   │   ├── User.js          Accounts: name, email, hashed password, role (customer/author/admin), active flag
│   │   ├── Book.js          Books: details, price, format, cover, private file path, chapters, approval status, rating, sales
│   │   ├── Order.js         A purchase: who bought which book, amount, invoice number
│   │   ├── Review.js        Rating (1–5) + comment, one per user per book
│   │   ├── Progress.js      Reading progress %, current chapter, bookmarks, notes
│   │   ├── Notification.js  In-app alerts for a user
│   │   └── AuditLog.js      Record of admin actions
│   ├── routes/              URL → controller mapping (no logic here)
│   │   ├── index.js         Combines all route files under /api
│   │   ├── authRoutes.js         /api/auth/*          register, login, admin-login, me, profile
│   │   ├── bookRoutes.js         /api/books/*         list, detail, upload, read, download, reviews of a book
│   │   ├── reviewRoutes.js       /api/reviews/:id     delete a review
│   │   ├── orderRoutes.js        /api/orders/*        buy a book, order history
│   │   ├── libraryRoutes.js      /api/library/*       my books, progress, bookmarks, notes
│   │   ├── notificationRoutes.js /api/notifications/* list, mark all read
│   │   └── adminRoutes.js        /api/admin/*         stats, users, books, orders, audit (admin only)
│   ├── controllers/         The actual logic for each route group
│   │   ├── authController.js          Register, login, admin login, profile update
│   │   ├── bookController.js          Catalogue, search/filter, featured, recommendations, create/update/delete, read, download
│   │   ├── orderController.js         Create order (simulated payment), order history
│   │   ├── libraryController.js       Library list, save progress, bookmarks, notes
│   │   ├── reviewController.js        List/add/delete reviews, recalculate book rating
│   │   ├── notificationController.js  List notifications, mark read
│   │   └── adminController.js         Dashboard stats, manage users, approve/feature/delete books, orders, audit log
│   ├── middleware/
│   │   ├── auth.js          `protect` (must be logged in), `authorize(role)` (role check), `optionalAuth`
│   │   ├── upload.js        File upload rules (cover images, EPUB/PDF/MOBI, size limit)
│   │   └── error.js         Not-found handler + one place that formats errors
│   ├── utils/
│   │   └── helpers.js       Small shared tools: token creation, notifications, "can this user read this book?", chapter parser
│   └── uploads/
│       ├── covers/          Cover images (public)
│       └── books/           Book files (PRIVATE – only served through a logged-in route)
│
├── frontend/                ═══ Readers & authors website (React + Vite) — port 5173 ═══
│   ├── index.html           Page shell, fonts, tab title
│   ├── vite.config.js       Dev server port + points Vite at the root .env
│   └── src/
│       ├── main.jsx         Starts React, wraps app in router/toast/auth providers
│       ├── App.jsx          ALL page URLs (routes) and which pages need login/role
│       ├── index.css        Whole site's styling (colour variables at the top)
│       ├── api/
│       │   └── client.js    Axios setup, API URL, adds the login token, `money()` formatter
│       ├── context/
│       │   ├── AuthContext.jsx   Current user, login(), register(), logout()
│       │   └── ToastContext.jsx  Small pop-up messages
│       ├── components/      Reusable pieces
│       │   ├── Navbar.jsx        Top bar
│       │   ├── Footer.jsx        Bottom bar
│       │   ├── BookCard.jsx      Book tile in grids
│       │   ├── BookCover.jsx     Real cover or generated typographic cover
│       │   ├── Stars.jsx         Star rating display / input
│       │   ├── AuthShell.jsx     Card layout shared by Login & Register
│       │   └── ProtectedRoute.jsx  Blocks pages unless logged in (and role matches)
│       └── pages/           One file per screen
│           ├── HomePage.jsx           /
│           ├── BrowsePage.jsx         /browse
│           ├── BookDetailPage.jsx     /book/:id
│           ├── LoginPage.jsx          /login
│           ├── RegisterPage.jsx       /register
│           ├── LibraryPage.jsx        /library
│           ├── ReaderPage.jsx         /read/:id
│           ├── OrdersPage.jsx         /orders
│           ├── NotificationsPage.jsx  /notifications
│           ├── ProfilePage.jsx        /profile
│           ├── AuthorStudioPage.jsx   /author
│           └── BookFormPage.jsx       /author/new  and  /author/edit/:id
│
└── admin/                   ═══ Admin panel (React + Vite) — port 5174 — different structure ═══
    ├── index.html
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── app/
        │   └── App.jsx                 Admin URLs + login guard
        ├── layouts/
        │   └── AdminLayout.jsx         Sidebar + top bar around every admin page
        ├── features/                   One folder per admin feature
        │   ├── auth/
        │   │   ├── AdminAuthContext.jsx  Admin login state (separate token from the website)
        │   │   └── LoginPage.jsx         Admin sign-in screen
        │   ├── dashboard/DashboardPage.jsx   Totals, 7-day revenue chart, top books, categories
        │   ├── books/
        │   │   ├── BooksPage.jsx         Approve / reject / feature / delete books
        │   │   └── AddBookPage.jsx       Admin adds a book (published instantly)
        │   ├── users/UsersPage.jsx       Change role, enable/disable, delete users
        │   ├── orders/OrdersPage.jsx     All purchases
        │   └── audit/AuditPage.jsx       History of admin actions
        ├── shared/
        │   ├── services/http.js          Axios setup, API URL, money/date formatters
        │   ├── components/               Pager.jsx, StatCard.jsx, Toast.jsx
        │   └── hooks/usePaged.js         Loads any paginated admin list
        └── styles/
            └── admin.css                 All admin styling
```

---

## 🔁 How one request flows (example: "Buy now")

`BookDetailPage.jsx` → `api/client.js` → `POST /api/orders` → `routes/orderRoutes.js` → `middleware/auth.js` (logged in?) → `controllers/orderController.js` (`createOrder`) → `models/Order.js` + `models/Book.js` → response → toast + book appears in `LibraryPage.jsx`.

**Rule of thumb:** screen problem → `frontend/src/pages` (or `admin/src/features`); wrong data / rules → `backend/controllers`; missing URL → `backend/routes`; database field → `backend/models`.
