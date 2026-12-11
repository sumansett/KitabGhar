import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { BookOpen, LayoutDashboard, Menu, PlusCircle, Receipt, Shield, Users, Wallet } from 'lucide-react';
import { useAdminAuth } from '../features/auth/AdminAuthContext.jsx';

const NAV = [
  ['/', LayoutDashboard, 'Dashboard', true],
  ['/books', BookOpen, 'Books'],
  ['/books/new', PlusCircle, 'Add book'],
  ['/users', Users, 'Users'],
  ['/orders', Receipt, 'Orders'],
  ['/payouts', Wallet, 'Payouts'],
  ['/audit', Shield, 'Audit log'],
];

export default function AdminLayout() {
  const { admin, logout } = useAdminAuth();
  const [open, setOpen] = useState(false);

  return (
    <div className="shell">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="side-brand">
          <span className="brand-mark"><BookOpen size={18} /></span>
          <span className="brand-text">Kitab<em>Ghar</em></span>
        </div>
        <nav onClick={() => setOpen(false)}>
          {NAV.map(([to, Icon, label, end]) => (
            <NavLink key={to} to={to} end={end || to === '/books'} className={({ isActive }) => (isActive ? 'active' : '')}>
              <Icon size={17} />{label}
            </NavLink>
          ))}
        </nav>
        <div className="side-foot">
          <div className="side-user">
            <div className="avatar">{admin.name[0]}</div>
            <div><strong>{admin.name}</strong><span>{admin.email}</span></div>
          </div>
          <button className="btn btn-block" onClick={logout}>Log out</button>
        </div>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <div className="content">
        <header className="topbar">
          <button className="menu-btn" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
          <span className="topbar-brand">
            <span className="brand-mark sm"><BookOpen size={16} /></span>
            <span className="brand-text">Kitab<em>Ghar</em></span>
          </span>
        </header>
        <main className="main"><Outlet /></main>
      </div>
    </div>
  );
}
