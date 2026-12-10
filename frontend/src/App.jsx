import { Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import HomePage from './pages/HomePage.jsx';
import BrowsePage from './pages/BrowsePage.jsx';
import BookDetailPage from './pages/BookDetailPage.jsx';
import LibraryPage from './pages/LibraryPage.jsx';
import ReaderPage from './pages/ReaderPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import OrdersPage from './pages/OrdersPage.jsx';
import NotificationsPage from './pages/NotificationsPage.jsx';
import AuthorStudioPage from './pages/AuthorStudioPage.jsx';
import BookFormPage from './pages/BookFormPage.jsx';

export default function App() {
  const { pathname } = useLocation();
  const immersive = pathname.startsWith('/read/'); // reader page hides site chrome

  return (
    <>
      {!immersive && <Navbar />}
      <main className={immersive ? '' : 'page'}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/browse" element={<BrowsePage />} />
          <Route path="/book/:id" element={<BookDetailPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/library" element={<ProtectedRoute><LibraryPage /></ProtectedRoute>} />
          <Route path="/read/:id" element={<ProtectedRoute><ReaderPage /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="/orders" element={<ProtectedRoute><OrdersPage /></ProtectedRoute>} />
          <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
          <Route path="/author" element={<ProtectedRoute roles={['author', 'admin']}><AuthorStudioPage /></ProtectedRoute>} />
          <Route path="/author/new" element={<ProtectedRoute roles={['author', 'admin']}><BookFormPage /></ProtectedRoute>} />
          <Route path="/author/edit/:id" element={<ProtectedRoute roles={['author', 'admin']}><BookFormPage /></ProtectedRoute>} />
          <Route path="*" element={<div className="container center-pad"><h1>Page not found</h1><p className="muted">That shelf seems to be empty.</p></div>} />
        </Routes>
      </main>
      {!immersive && <Footer />}
    </>
  );
}
