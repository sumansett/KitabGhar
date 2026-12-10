import { useEffect, useState } from 'react';
import { BookOpen, IndianRupee, PenTool, Receipt, TrendingUp, Users } from 'lucide-react';
import http, { errMsg, fmtDateTime, money } from '../../shared/services/http.js';
import StatCard from '../../shared/components/StatCard.jsx';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    http.get('/admin/stats').then((r) => setData(r.data)).catch((e) => setError(errMsg(e)));
  }, []);

  if (error) return <div className="alert">{error}</div>;
  if (!data) return <p className="muted">Loading dashboard…</p>;

  const { totals, series, topBooks, recentOrders, byCategory } = data;
  const maxRev = Math.max(1, ...series.map((s) => s.revenue));
  const maxCat = Math.max(1, ...byCategory.map((c) => c.count));

  return (
    <>
      <div className="page-title"><h1>Dashboard</h1><p className="muted">A quick look at how KitabGhar is doing.</p></div>

      <div className="stat-grid stat-grid-3">
        <StatCard icon={<Users size={16} />} label="Readers" value={totals.readers} tone="indigo" />
        <StatCard icon={<PenTool size={16} />} label="Authors" value={totals.authors} tone="teal" />
        <StatCard icon={<BookOpen size={16} />} label="Live books" value={totals.books} hint={totals.pendingBooks ? `${totals.pendingBooks} awaiting review` : 'All reviewed'} tone="amber" />
        <StatCard icon={<Receipt size={16} />} label="Orders" value={totals.orders} tone="rose" />
        <StatCard icon={<IndianRupee size={16} />} label="Gross revenue" value={money(totals.revenue)} tone="indigo" />
        <StatCard icon={<TrendingUp size={16} />} label="Admin profit" value={money(totals.adminProfit)} hint={`${totals.adminSharePercent ?? 30}% platform share`} tone="green" />
      </div>

      <div className="two-col">
        <section className="panel">
          <h2>Revenue · last 7 days</h2>
          <div className="bars" role="img" aria-label="Revenue per day for the last seven days">
            {series.map((s) => (
              <div key={s.date} className="bar-col" title={`${s.date} · ${s.orders} orders · ${money(s.revenue)}`}>
                <span className="bar-val">{s.revenue ? money(s.revenue) : ''}</span>
                <div className="bar-track">
                  <div className="bar" style={{ height: `${s.revenue ? Math.max(4, (s.revenue / maxRev) * 100) : 0}%` }} />
                </div>
                <span className="bar-label">{new Date(`${s.date}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short' })}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="panel">
          <h2>Books by category</h2>
          {byCategory.length === 0 && <p className="muted">No books yet.</p>}
          {byCategory.map((c) => (
            <div key={c.name} className="hbar">
              <span>{c.name}</span>
              <div><i style={{ width: `${(c.count / maxCat) * 100}%` }} /></div>
              <b>{c.count}</b>
            </div>
          ))}
        </section>
      </div>

      <div className="two-col">
        <section className="panel">
          <h2>Top selling books</h2>
          {topBooks.length === 0 ? <p className="muted">No sales yet.</p> : (
            <ol className="rank">
              {topBooks.map((b) => (
                <li key={b._id}><div><strong>{b.title}</strong><span className="muted small">{b.author}</span></div><b>{b.sales} sold</b></li>
              ))}
            </ol>
          )}
        </section>
        <section className="panel">
          <h2>Recent orders</h2>
          {recentOrders.length === 0 ? <p className="muted">No orders yet.</p> : (
            <ul className="feed">
              {recentOrders.map((o) => (
                <li key={o._id}>
                  <div><strong>{o.user?.name || 'Deleted user'}</strong> bought <em>{o.book?.title || 'a removed book'}</em><span className="muted small">{fmtDateTime(o.createdAt)}</span></div>
                  <b>{money(o.amount)}</b>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
