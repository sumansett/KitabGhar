import { fmtDateTime, money } from '../../shared/services/http.js';
import usePaged from '../../shared/hooks/usePaged.js';
import Pager from '../../shared/components/Pager.jsx';

export default function OrdersPage() {
  const { rows, loading, page, pages, total, setPage } = usePaged('/admin/orders', {}, 'orders');
  return (
    <>
      <div className="page-title"><h1>Orders</h1><p className="muted">{total} orders in total</p></div>
      <div className="panel table-panel">
        <table>
          <thead><tr><th>Invoice</th><th>Reader</th><th>Book</th><th>Date</th><th>Status</th><th className="right">Amount</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan="6" className="muted">Loading…</td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan="6" className="muted">No orders yet.</td></tr>}
            {rows.map((o) => (
              <tr key={o._id}>
                <td className="mono">{o.invoiceNo}</td>
                <td>{o.user?.name || <span className="muted">Deleted</span>}<div className="muted small">{o.user?.email}</div></td>
                <td>{o.book?.title || <span className="muted">Removed</span>}</td>
                <td>{fmtDateTime(o.createdAt)}</td>
                <td><span className={`pill ${o.status === 'paid' ? 'green' : 'amber'}`}>{o.status}</span></td>
                <td className="right"><strong>{money(o.amount)}</strong></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} pages={pages} onChange={setPage} />
    </>
  );
}
