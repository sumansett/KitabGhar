import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client.js';
import BookCover from '../components/BookCover.jsx';

export default function LibraryPage() {
  const [items, setItems] = useState(null);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    api.get('/library').then((r) => setItems(r.data.items)).catch(() => setItems([]));
  }, []);

  if (!items) return <div className="container center-pad muted">Loading your shelf…</div>;

  const shown = items.filter((i) =>
    filter === 'all' ? true : filter === 'reading' ? i.percent > 0 && i.percent < 100 : filter === 'unread' ? i.percent === 0 : i.percent >= 100
  );
  const continueItem = [...items].filter((i) => i.percent > 0 && i.percent < 100).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))[0];

  return (
    <div className="container">
      <div className="page-head"><h1>My library</h1><p className="muted">{items.length} {items.length === 1 ? 'book' : 'books'} on your shelf</p></div>

      {continueItem && (
        <Link to={`/read/${continueItem.book._id}`} className="continue">
          <BookCover book={continueItem.book} size="sm" />
          <div>
            <span className="eyebrow">Continue reading</span>
            <h3>{continueItem.book.title}</h3>
            <p className="muted">{continueItem.book.author}</p>
            <div className="progress"><span style={{ width: `${continueItem.percent}%` }} /></div>
            <span className="small muted">{Math.round(continueItem.percent)}% complete</span>
          </div>
        </Link>
      )}

      <div className="tabs">
        {[['all', 'All'], ['reading', 'Reading'], ['unread', 'Not started'], ['done', 'Finished']].map(([k, label]) => (
          <button key={k} className={filter === k ? 'active' : ''} onClick={() => setFilter(k)}>{label}</button>
        ))}
      </div>

      {items.length === 0 ? (
        <div className="empty"><h3>Your shelf is empty</h3><p className="muted">Books you buy or add for free will appear here.</p><Link className="btn btn-primary" to="/browse">Browse books</Link></div>
      ) : shown.length === 0 ? (
        <p className="muted center-pad">Nothing in this tab yet.</p>
      ) : (
        <div className="grid">
          {shown.map(({ book, percent }) => (
            <div key={book._id} className="lib-card">
              <Link to={`/read/${book._id}`}><BookCover book={book} /></Link>
              <h3 title={book.title}>{book.title}</h3>
              <p className="muted small">{book.author}</p>
              <div className="progress"><span style={{ width: `${percent}%` }} /></div>
              <div className="lib-actions">
                <span className="small muted">{Math.round(percent)}%</span>
                <Link to={`/read/${book._id}`} className="btn btn-sm btn-primary">{percent > 0 ? 'Resume' : 'Start'}</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
