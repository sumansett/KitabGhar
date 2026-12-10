import { Navigate, Route, Routes } from 'react-router-dom';
import { useAdminAuth } from '../features/auth/AdminAuthContext.jsx';
import AdminLayout from '../layouts/AdminLayout.jsx';
import LoginPage from '../features/auth/LoginPage.jsx';
import DashboardPage from '../features/dashboard/DashboardPage.jsx';
import BooksPage from '../features/books/BooksPage.jsx';
import AddBookPage from '../features/books/AddBookPage.jsx';
import UsersPage from '../features/users/UsersPage.jsx';
import OrdersPage from '../features/orders/OrdersPage.jsx';
import PayoutsPage from '../features/payouts/PayoutsPage.jsx';
import AuditPage from '../features/audit/AuditPage.jsx';

function Guard({ children }) {
  const { admin, loading } = useAdminAuth();
  if (loading) return <div className="boot">Loading…</div>;
  return admin ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<Guard><AdminLayout /></Guard>}>
        <Route index element={<DashboardPage />} />
        <Route path="books" element={<BooksPage />} />
        <Route path="books/new" element={<AddBookPage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="payouts" element={<PayoutsPage />} />
        <Route path="audit" element={<AuditPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
