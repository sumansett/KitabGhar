import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import http, { errMsg, fmtDate, money } from '../../shared/services/http.js';
import usePaged from '../../shared/hooks/usePaged.js';
import Pager from '../../shared/components/Pager.jsx';
import { useToast } from '../../shared/components/Toast.jsx';

export default function BooksPage() {
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const { rows, loading, page, pages, total, setPage, reload } = usePaged('/admin/books', { status, search: q }, 'books');

  const run = async (fn, ok) => {
    try { await fn(); toast.success(ok); reload(); } catch (e) { toast.error(errMsg(e)); }
  };
  const setBookStatus = (b, s) => run(() => http.put(`/admin/books/${b._id}/status`, { status: s }), `Book ${s}`);
  const feature = (b) => run(() => http.put(`/admin/books/${b._id}/feature`), b.featured ? 'Removed from featured' : 'Marked featured');
  const remove = (b) => window.confirm(`Delete "${b.title}" permanently?`) && run(() => http.delete(`/admin/books/${b._id}`), 'Book deleted');

  return (
    <>
      <div className="page-title row">
        <div><h1>Books</h1><p className="muted">{total} books · approve submissions and curate the catalogue</p></div>
        <Link to="/books/new" className="btn btn-primary">+ Add book</Link>
      </div>

      <div className="toolbar">
        <form onSubmit={(e) => { e.preventDefault(); setQ(search); }}>
          <input placeholder="Search title or author…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <button className="btn">Search</button>
        </form>
        <div className="segmented">
          {[['', 'All'], ['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected']].map(([k, l]) => (
            <button key={k} className={status === k ? 'active' : ''} onClick={() => setStatus(k)}>{l}</button>
          ))}
        </div>
      </div>

      <div className="panel table-panel">
        <table>
          <thead><tr><th>Book</th><th>Publisher</th><th>Price</th><th>Sales</th><th>Status</th><th className="right">Actions</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan="6" className="muted">Loading…</td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan="6" className="muted">No books match.</td></tr>}
            {rows.map((b) => (
              <tr key={b._id}>
                <td>
                  <strong>{b.title}</strong>{b.featured && <span className="pill amber"><Star size={11} /> featured</span>}
                  <div className="muted small">{b.author} · {b.category} · {b.format} · {fmtDate(b.createdAt)}</div>
                </td>
                <td>{b.publisher?.name || <span className="muted">—</span>}</td>
                <td>{b.price ? money(b.price) : 'Free'}</td>
                <td>{b.sales}</td>
                <td><span className={`pill ${b.status === 'approved' ? 'green' : b.status === 'pending' ? 'amber' : 'red'}`}>{b.status}</span></td>
                <td className="right">
                  <div className="actions">
                    {b.status !== 'approved' && <button className="btn btn-sm btn-primary" onClick={() => setBookStatus(b, 'approved')}>Approve</button>}
                    {b.status !== 'rejected' && <button className="btn btn-sm" onClick={() => setBookStatus(b, 'rejected')}>Reject</button>}
                    {b.status === 'approved' && <button className="btn btn-sm" onClick={() => feature(b)}>{b.featured ? 'Unfeature' : 'Feature'}</button>}
                    <button className="btn btn-sm btn-danger" onClick={() => remove(b)}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} pages={pages} onChange={setPage} />
    </>
  );
}
