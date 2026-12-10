import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Clock, IndianRupee, TrendingUp, Wallet } from 'lucide-react';
import http, { errMsg, fmtDateTime, money } from '../../shared/services/http.js';
import StatCard from '../../shared/components/StatCard.jsx';
import Pager from '../../shared/components/Pager.jsx';
import { useToast } from '../../shared/components/Toast.jsx';

const METHODS = { bank_transfer: 'Bank transfer', upi: 'UPI', manual: 'Manual' };

export default function PayoutsPage() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [paying, setPaying] = useState(null);
  const [form, setForm] = useState({ amount: '', method: 'bank_transfer', reference: '', note: '' });
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    http
      .get('/admin/payouts', { params: { page } })
      .then((r) => {
        setData(r.data);
        setError('');
      })
      .catch((e) => setError(errMsg(e)));
  }, [page]);

  useEffect(() => { load(); }, [load]);

  const openPayModal = (row) => {
    setPaying(row);
    setForm({
      amount: String(row.balanceDue > 0 ? row.balanceDue : row.authorEarnings || ''),
      method: 'bank_transfer',
      reference: '',
      note: '',
    });
  };

  const submitPay = async (e) => {
    e.preventDefault();
    if (!paying) return;
    setBusy(true);
    try {
      await http.post('/admin/payouts', {
        authorId: paying.author._id,
        amount: Number(form.amount),
        method: form.method,
        reference: form.reference,
        note: form.note,
      });
      toast.success(`Paid ${money(form.amount)} to ${paying.author.name}`);
      setPaying(null);
      load();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  if (error) return <div className="alert">{error}</div>;
  if (!data) return <p className="muted">Loading author payouts…</p>;

  const { sharePercent, totals, authors, payouts, pages, total } = data;

  return (
    <>
      <div className="page-title">
        <h1>Author payouts</h1>
        <p className="muted">Pay authors based on their book sales ({sharePercent}% author revenue share) and track all payments.</p>
      </div>

      <div className="stat-grid">
        <StatCard icon={<IndianRupee size={16} />} label="Gross sales" value={money(totals.grossSales)} tone="indigo" />
        <StatCard icon={<Wallet size={16} />} label={`Author share (${sharePercent}%)`} value={money(totals.authorEarnings)} tone="teal" />
        <StatCard icon={<TrendingUp size={16} />} label={`Admin profit (${100 - sharePercent}%)`} value={money(totals.adminProfit)} tone="green" />
        <StatCard icon={<CheckCircle2 size={16} />} label="Paid out" value={money(totals.totalPaid)} tone="indigo" />
        <StatCard icon={<Clock size={16} />} label="Pending" value={money(totals.balanceDue)} tone="amber" />
      </div>

      <section className="panel table-panel section-gap">
        <div className="panel-head">
          <h2>Authors &amp; earnings</h2>
          <span className="muted small">{authors.length} {authors.length === 1 ? 'author' : 'authors'}</span>
        </div>
        <table>
          <thead>
            <tr>
              <th>Author</th>
              <th>Books</th>
              <th>Sold</th>
              <th>Gross sales</th>
              <th>Share ({sharePercent}%)</th>
              <th>Paid</th>
              <th>Balance due</th>
              <th className="right">Action</th>
            </tr>
          </thead>
          <tbody>
            {authors.length === 0 && <tr><td colSpan="8" className="muted">No authors yet.</td></tr>}
            {authors.map((a) => (
              <tr key={a.author._id}>
                <td>
                  <strong>{a.author.name}</strong>
                  <div className="muted small">{a.author.email}</div>
                </td>
                <td>{a.bookCount}</td>
                <td>{a.copiesSold}</td>
                <td>{money(a.grossSales)}</td>
                <td><strong>{money(a.authorEarnings)}</strong></td>
                <td>{money(a.totalPaid)}</td>
                <td>
                  <span className={`pill ${a.balanceDue > 0 ? 'amber' : a.totalPaid > 0 ? 'green' : ''}`}>
                    {a.balanceDue > 0 ? money(a.balanceDue) : a.totalPaid > 0 ? 'Settled' : '₹0'}
                  </span>
                </td>
                <td className="right">
                  <button
                    className={`btn btn-sm ${a.balanceDue > 0 ? 'btn-primary' : ''}`}
                    disabled={a.grossSales === 0}
                    onClick={() => openPayModal(a)}
                  >
                    Pay author
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="panel table-panel">
        <div className="panel-head">
          <h2>Payment history</h2>
          <span className="muted small">{total} {total === 1 ? 'payment' : 'payments'}</span>
        </div>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Author</th>
              <th>Method</th>
              <th>Reference</th>
              <th>Note</th>
              <th>Recorded by</th>
              <th className="right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {payouts.length === 0 && <tr><td colSpan="7" className="muted">No payouts recorded yet.</td></tr>}
            {payouts.map((p) => (
              <tr key={p._id}>
                <td>{fmtDateTime(p.createdAt)}</td>
                <td><strong>{p.author?.name || 'Deleted'}</strong><div className="muted small">{p.author?.email}</div></td>
                <td>{METHODS[p.method] || p.method}</td>
                <td className="mono">{p.reference || '—'}</td>
                <td>{p.note || <span className="muted">—</span>}</td>
                <td>{p.paidBy?.name || 'Admin'}</td>
                <td className="right"><strong>{money(p.amount)}</strong></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <Pager page={page} pages={pages} onChange={setPage} />

      {paying && (
        <div className="modal-backdrop" onClick={() => !busy && setPaying(null)}>
          <form className="modal" onSubmit={submitPay} onClick={(e) => e.stopPropagation()}>
            <h2>Pay {paying.author.name}</h2>
            <p className="muted small">
              Earned ({sharePercent}%): {money(paying.authorEarnings)} · Already paid: {money(paying.totalPaid)} · Due: {money(paying.balanceDue)}
            </p>
            <div className="form-stack">
              <label>
                Payout amount
                <input
                  type="number"
                  min="1"
                  required
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                />
              </label>
              <label>
                Payment method
                <select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>
                  <option value="bank_transfer">Bank transfer</option>
                  <option value="upi">UPI</option>
                  <option value="manual">Manual / Cash</option>
                </select>
              </label>
              <label>
                {form.method === 'upi' ? 'UPI ID / Transaction Ref (optional)' : 'Reference / Transaction ID (optional)'}
                <input
                  value={form.reference}
                  onChange={(e) => setForm({ ...form, reference: e.target.value })}
                  placeholder={form.method === 'upi' ? 'e.g. author@upi or UTR12345678' : 'e.g. UTR12345678'}
                />
              </label>
              <label>
                Note (optional)
                <input
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                  placeholder="e.g. December royalty payout"
                />
              </label>
            </div>
            <div className="actions end">
              <button type="button" className="btn" disabled={busy} onClick={() => setPaying(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={busy}>{busy ? 'Recording…' : 'Confirm payout'}</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
