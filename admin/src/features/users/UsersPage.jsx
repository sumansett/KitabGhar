import { useState } from 'react';
import { PenTool, ShieldCheck, Users } from 'lucide-react';
import http, { errMsg, fmtDate } from '../../shared/services/http.js';
import usePaged from '../../shared/hooks/usePaged.js';
import Pager from '../../shared/components/Pager.jsx';
import { useToast } from '../../shared/components/Toast.jsx';
import { useAdminAuth } from '../auth/AdminAuthContext.jsx';

function UserSection({ title, icon, emptyText, state, adminId, onPatch, onRemove }) {
  const { rows, loading, page, pages, total, setPage } = state;
  return (
    <section className="section-gap">
      <div className="panel table-panel">
        <div className="panel-head">
          <h2 className="panel-title-icon">{icon} {title}</h2>
          <span className="muted small">{total} {total === 1 ? 'account' : 'accounts'}</span>
        </div>
        <table>
          <thead>
            <tr><th>User</th><th>Role</th><th>Joined</th><th>Status</th><th className="right">Actions</th></tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan="5" className="muted">Loading…</td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan="5" className="muted">{emptyText}</td></tr>}
            {rows.map((u) => {
              const me = u._id === adminId;
              return (
                <tr key={u._id}>
                  <td><strong>{u.name}</strong>{me && <span className="pill">you</span>}<div className="muted small">{u.email}</div></td>
                  <td>
                    <select value={u.role} disabled={me} onChange={(e) => onPatch(u, { role: e.target.value })}>
                      <option value="customer">Reader</option>
                      <option value="author">Author</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td>{fmtDate(u.createdAt)}</td>
                  <td><span className={`pill ${u.isActive ? 'green' : 'red'}`}>{u.isActive ? 'Active' : 'Disabled'}</span></td>
                  <td className="right">
                    {!me && (
                      <div className="actions">
                        <button className="btn btn-sm" onClick={() => onPatch(u, { isActive: !u.isActive })}>{u.isActive ? 'Disable' : 'Enable'}</button>
                        <button className="btn btn-sm btn-danger" onClick={() => onRemove(u)}>Delete</button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Pager page={page} pages={pages} onChange={setPage} />
    </section>
  );
}

export default function UsersPage() {
  const toast = useToast();
  const { admin } = useAdminAuth();
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');

  const authors = usePaged('/admin/users', { search: q, role: 'author' }, 'users');
  const readers = usePaged('/admin/users', { search: q, role: 'customer' }, 'users');
  const admins = usePaged('/admin/users', { search: q, role: 'admin' }, 'users');

  const reloadAll = () => {
    authors.reload();
    readers.reload();
    admins.reload();
  };

  const patch = async (u, body) => {
    try { await http.put(`/admin/users/${u._id}`, body); toast.success('User updated'); reloadAll(); } catch (e) { toast.error(errMsg(e)); }
  };
  const remove = async (u) => {
    if (!window.confirm(`Delete ${u.name} (${u.email})? This cannot be undone.`)) return;
    try { await http.delete(`/admin/users/${u._id}`); toast.success('User deleted'); reloadAll(); } catch (e) { toast.error(errMsg(e)); }
  };

  const totalAccounts = authors.total + readers.total + admins.total;

  return (
    <>
      <div className="page-title">
        <h1>Users</h1>
        <p className="muted">{totalAccounts} accounts · {authors.total} authors, {readers.total} readers</p>
      </div>
      <div className="toolbar">
        <form onSubmit={(e) => { e.preventDefault(); setQ(search); }}>
          <input placeholder="Search name or email…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <button className="btn">Search</button>
          {q && <button type="button" className="btn" onClick={() => { setSearch(''); setQ(''); }}>Clear</button>}
        </form>
      </div>

      <UserSection
        title="Authors"
        icon={<PenTool size={18} />}
        emptyText="No authors found."
        state={authors}
        adminId={admin.id}
        onPatch={patch}
        onRemove={remove}
      />

      <UserSection
        title="Readers"
        icon={<Users size={18} />}
        emptyText="No readers found."
        state={readers}
        adminId={admin.id}
        onPatch={patch}
        onRemove={remove}
      />

      {admins.total > 0 && (
        <UserSection
          title="Admins"
          icon={<ShieldCheck size={18} />}
          emptyText="No admins found."
          state={admins}
          adminId={admin.id}
          onPatch={patch}
          onRemove={remove}
        />
      )}
    </>
  );
}
