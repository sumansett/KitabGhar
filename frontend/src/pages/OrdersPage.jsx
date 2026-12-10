import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { money } from '../api/client.js';

export default function OrdersPage() {
  const [orders, setOrders] = useState(null);
  useEffect(() => { api.get('/orders/mine').then((r) => setOrders(r.data.orders)).catch(() => setOrders([])); }, []);

  if (!orders) return <div className="container center-pad muted">Loading…</div>;
  return (
    <div className="container narrow">
      <div className="page-head"><h1>Order history</h1></div>
      {orders.length === 0 ? (
        <div className="empty"><p className="muted">No orders yet.</p><Link to="/browse" className="btn btn-primary">Browse books</Link></div>
      ) : (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>Invoice</th><th>Book</th><th>Date</th><th className="right">Amount</th></tr></thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o._id}>
                  <td className="mono">{o.invoiceNo}</td>
                  <td>{o.book ? <Link to={`/book/${o.book._id}`}>{o.book.title}</Link> : <span className="muted">Removed book</span>}</td>
                  <td>{new Date(o.createdAt).toLocaleDateString()}</td>
                  <td className="right">{money(o.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
