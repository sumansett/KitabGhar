import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { CURRENCY, errMsg, money } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import BookCover from '../components/BookCover.jsx';

const METHODS = { bank_transfer: 'Bank transfer', upi: 'UPI', manual: 'Manual' };
const fmtMoney = (n) => (n > 0 ? money(n) : `${CURRENCY}0`);

export default function AuthorStudioPage() {
  const toast = useToast();
  const [books, setBooks] = useState(null);
  const [payoutInfo, setPayoutInfo] = useState({ summary: null, payouts: [] });

  const load = () => {
    api.get('/books/mine').then((r) => setBooks(r.data.books)).catch(() => setBooks([]));
    api.get('/books/mine/payouts').then((r) => setPayoutInfo(r.data)).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const remove = async (b) => {
    if (!window.confirm(`Delete "${b.title}" permanently?`)) return;
    try { await api.delete(`/books/${b._id}`); toast.success('Book deleted'); load(); } catch (e) { toast.error(errMsg(e)); }
  };

  if (!books) return <div className="container center-pad muted">Loading…</div>;

  const sales = books.reduce((s, b) => s + b.sales, 0);
  const revenue = books.reduce((s, b) => s + b.sales * b.price, 0);
  const sharePercent = payoutInfo.summary?.sharePercent || 70;
  const earnings = payoutInfo.summary?.authorEarnings ?? Math.round((revenue * sharePercent) / 100);
  const totalPaid = payoutInfo.summary?.totalPaid || 0;
  const balanceDue = payoutInfo.summary?.balanceDue ?? Math.max(0, earnings - totalPaid);

  return (
    <div className="container">
      <div className="page-head row">
        <div><h1>Author Studio</h1><p className="muted">Upload books, track sales and view payouts.</p></div>
        <Link to="/author/new" className="btn btn-primary">+ New book</Link>
      </div>

      <div className="stat-row">
        <div className="stat"><span>Books</span><strong>{books.length}</strong></div>
        <div className="stat"><span>Copies sold</span><strong>{sales}</strong></div>
        <div className="stat"><span>Gross sales</span><strong>{fmtMoney(revenue)}</strong></div>
        <div className="stat"><span>Your share ({sharePercent}%)</span><strong>{fmtMoney(earnings)}</strong></div>
        <div className="stat"><span>Paid to you</span><strong>{fmtMoney(totalPaid)}</strong></div>
        <div className="stat"><span>Pending payout</span><strong>{fmtMoney(balanceDue)}</strong></div>
      </div>

      {books.length === 0 ? (
        <div className="empty"><h3>Nothing published yet</h3><p className="muted">Upload your first book. It goes live once an admin approves it.</p><Link to="/author/new" className="btn btn-primary">Upload a book</Link></div>
      ) : (
        <div className="card">
          {books.map((b) => (
            <div key={b._id} className="author-row">
              <BookCover book={b} size="xs" />
              <div className="author-row-info">
                <Link to={`/book/${b._id}`}><strong>{b.title}</strong></Link>
                <span className="muted small">{b.category} · {b.format} · {money(b.price)} · {b.sales} sold</span>
              </div>
              <span className={`badge badge-${b.status}`}>{b.status}</span>
              <div className="btn-row">
                <Link to={`/author/edit/${b._id}`} className="btn btn-sm btn-ghost">Edit</Link>
                <button className="btn btn-sm btn-danger" onClick={() => remove(b)}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <section className="section">
        <div className="section-head">
          <div>
            <h2>Payout history</h2>
            <p className="muted">Payments sent to you by the admin ({sharePercent}% revenue share).</p>
          </div>
        </div>
        {payoutInfo.payouts.length === 0 ? (
          <div className="empty"><p className="muted">No payouts recorded yet.</p></div>
        ) : (
          <div className="card table-wrap">
            <table>
              <thead>
                <tr><th>Date</th><th>Method</th><th>Reference</th><th>Note</th><th className="right">Amount</th></tr>
              </thead>
              <tbody>
                {payoutInfo.payouts.map((p) => (
                  <tr key={p._id}>
                    <td>{new Date(p.createdAt).toLocaleDateString()}</td>
                    <td>{METHODS[p.method] || p.method}</td>
                    <td className="mono">{p.reference || '—'}</td>
                    <td>{p.note || <span className="muted">—</span>}</td>
                    <td className="right"><strong>{fmtMoney(p.amount)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
