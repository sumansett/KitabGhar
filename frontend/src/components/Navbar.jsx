import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Bell, BookOpen, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import api, { APP_NAME } from '../api/client.js';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [unread, setUnread] = useState(0);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!user) return setUnread(0);
    api.get('/notifications').then((r) => setUnread(r.data.unread)).catch(() => {});
  }, [user]);

  useEffect(() => {
    const close = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenu(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const submit = (e) => {
    e.preventDefault();
    navigate(`/browse?search=${encodeURIComponent(q)}`);
    setOpen(false);
  };

  const link = ({ isActive }) => (isActive ? 'active' : '');

  return (
    <header className="navbar">
      <div className="container nav-inner">
        <Link to="/" className="brand" onClick={() => setOpen(false)}>
          <span className="brand-mark"><BookOpen size={18} /></span>
          <span>{APP_NAME}</span>
        </Link>

        <button className="nav-toggle" onClick={() => setOpen(!open)} aria-label="Toggle menu">
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>

        <nav className={`nav-links ${open ? 'open' : ''}`} onClick={() => setOpen(false)}>
          <NavLink to="/" end className={link}>Home</NavLink>
          <NavLink to="/browse" className={link}>Browse</NavLink>
          {user && <NavLink to="/library" className={link}>My Library</NavLink>}
          {user && (user.role === 'author' || user.role === 'admin') && <NavLink to="/author" className={link}>Author Studio</NavLink>}
        </nav>

        <form className={`nav-search ${open ? 'open' : ''}`} onSubmit={submit} role="search">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search books, authors, genres" aria-label="Search books" />
        </form>

        <div className={`nav-actions ${open ? 'open' : ''}`}>
          {user ? (
            <>
              <Link to="/notifications" className="icon-btn" aria-label="Notifications" onClick={() => setOpen(false)}>
                <Bell size={19} />{unread > 0 && <span className="dot">{unread > 9 ? '9+' : unread}</span>}
              </Link>
              <div className="user-menu" ref={menuRef}>
                <button className="avatar" onClick={() => setMenu(!menu)} aria-label="Account menu">
                  {user.name[0].toUpperCase()}
                </button>
                {menu && (
                  <div className="dropdown" onClick={() => { setMenu(false); setOpen(false); }}>
                    <div className="dropdown-head">
                      <strong>{user.name}</strong>
                      <span className="muted small">{user.email}</span>
                    </div>
                    <Link to="/profile">Profile</Link>
                    <Link to="/orders">Order history</Link>
                    <button onClick={() => { logout(); navigate('/'); }}>Log out</button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost" onClick={() => setOpen(false)}>Log in</Link>
              <Link to="/register" className="btn btn-primary" onClick={() => setOpen(false)}>Sign up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
