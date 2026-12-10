import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import api from '../api/client.js';

export default function NotificationsPage() {
  const [items, setItems] = useState(null);

  useEffect(() => {
    api.get('/notifications').then(async (r) => {
      setItems(r.data.notifications);
      if (r.data.unread) await api.put('/notifications/read-all').catch(() => {});
    }).catch(() => setItems([]));
  }, []);

  if (!items) return <div className="container center-pad muted">Loading…</div>;
  return (
    <div className="container narrow">
      <div className="page-head"><h1>Notifications</h1></div>
      {items.length === 0 ? (
        <div className="empty"><p className="muted empty-inline"><CheckCircle2 size={18} /> You are all caught up.</p></div>
      ) : (
        <div className="notif-list">
          {items.map((n) => (
            <div key={n._id} className={`notif notif-${n.type} ${n.read ? '' : 'unread'}`}>
              <div>
                <strong>{n.title}</strong>
                <p className="muted">{n.message}</p>
                {n.link && <Link to={n.link} className="small">Open →</Link>}
              </div>
              <span className="muted small">{new Date(n.createdAt).toLocaleString()}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
