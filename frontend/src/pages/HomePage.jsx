import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { errMsg } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import BookCard from '../components/BookCard.jsx';

function Shelf({ title, subtitle, books, to }) {
  if (!books.length) return null;
  return (
    <section className="section">
      <div className="section-head">
        <div>
          <h2>{title}</h2>
          {subtitle && <p className="muted">{subtitle}</p>}
        </div>
        {to && <Link to={to} className="link-arrow">See all →</Link>}
      </div>
      <div className="grid">{books.map((b) => <BookCard key={b._id} book={b} />)}</div>
    </section>
  );
}

export default function HomePage() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [upgrading, setUpgrading] = useState(false);
  const [q, setQ] = useState('');
  const [featured, setFeatured] = useState([]);
  const [fresh, setFresh] = useState([]);
  const [top, setTop] = useState([]);
  const [recs, setRecs] = useState([]);
  const [cats, setCats] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/books/featured'),
      api.get('/books?sort=newest&limit=8'),
      api.get('/books?sort=rating&limit=4'),
      api.get('/books/categories'),
    ])
      .then(([f, n, t, c]) => {
        setFeatured(f.data.books);
        setFresh(n.data.books);
        setTop(t.data.books);
        setCats(c.data.categories);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (user) api.get('/books/recommendations').then((r) => setRecs(r.data.books.slice(0, 4))).catch(() => {});
    else setRecs([]);
  }, [user]);

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-copy">
            <h1>Find your next favourite story, and read it anywhere.</h1>
            <p>Browse a growing shelf of eBooks, keep them in your personal library, and pick up exactly where you left off on any device.</p>
            <form
              className="hero-search"
              onSubmit={(e) => {
                e.preventDefault();
                navigate(`/browse?search=${encodeURIComponent(q)}`);
              }}
            >
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Try “mystery”, “recipes”, “poetry”…" aria-label="Search books" />
              <button className="btn btn-primary">Search</button>
            </form>
            {!user && (
              <p className="muted small">
                New here? <Link to="/register">Create a free account</Link> to start your library.
              </p>
            )}
          </div>
          <div className="hero-art" aria-hidden="true">
            <svg viewBox="0 0 320 260" width="100%" role="img">
              <ellipse cx="160" cy="236" rx="130" ry="12" fill="#E7DCC8" />
              <rect x="40" y="170" width="240" height="46" rx="6" fill="#5E8C7B" />
              <rect x="40" y="170" width="240" height="8" rx="4" fill="#79A596" />
              <rect x="60" y="124" width="210" height="44" rx="6" fill="#D9A05B" />
              <rect x="60" y="124" width="210" height="8" rx="4" fill="#E7BB80" />
              <rect x="48" y="80" width="200" height="42" rx="6" fill="#C97B6B" />
              <rect x="48" y="80" width="200" height="8" rx="4" fill="#DA9A8C" />
              <rect x="70" y="40" width="170" height="38" rx="6" fill="#6E86B8" />
              <rect x="70" y="40" width="170" height="8" rx="4" fill="#8FA3CC" />
              <circle cx="262" cy="52" r="22" fill="#F4D58D" opacity=".8" />
            </svg>
          </div>
        </div>
      </section>

      <div className="container">
        {cats.length > 0 && (
          <section className="chips-row" aria-label="Categories">
            {cats.map((c) => (
              <Link key={c.name} to={`/browse?category=${encodeURIComponent(c.name)}`} className="chip">
                {c.name} <span>{c.count}</span>
              </Link>
            ))}
          </section>
        )}

        {loading && <p className="center-pad muted">Opening the shelves…</p>}
        {!loading && !fresh.length && (
          <div className="empty">
            <h3>No books yet</h3>
            <p className="muted">Run <code>npm run seed</code> in the backend folder to add demo books.</p>
          </div>
        )}

        {recs.length > 0 && <Shelf title="Picked for you" subtitle="Based on what is in your library" books={recs} />}
        <Shelf title="Featured" subtitle="Hand-picked by our editors" books={featured.slice(0, 4)} />
        <Shelf title="New arrivals" books={fresh.slice(0, 8)} to="/browse?sort=newest" />
        <Shelf title="Top rated" subtitle="Loved by readers" books={top} to="/browse?sort=rating" />

        <section className="cta">
          <div>
            <h2>Write something worth reading?</h2>
            <p>Join as an author to upload your eBooks, set your price and reach readers directly.</p>
          </div>
          {!user ? (
            <Link to="/register?role=author" className="btn btn-accent">Start publishing</Link>
          ) : user.role === 'author' || user.role === 'admin' ? (
            <Link to="/author" className="btn btn-accent">Start publishing</Link>
          ) : (
            <button
              type="button"
              className="btn btn-accent"
              disabled={upgrading}
              onClick={async () => {
                if (!window.confirm('Enable Author mode on your account so you can publish eBooks?')) return;
                setUpgrading(true);
                try {
                  const { data } = await api.put('/auth/profile', { role: 'author' });
                  setUser(data.user);
                  toast.success('Author Studio unlocked!');
                  navigate('/author');
                } catch (e) {
                  toast.error(errMsg(e));
                } finally {
                  setUpgrading(false);
                }
              }}
            >
              {upgrading ? 'Enabling…' : 'Start publishing'}
            </button>
          )}
        </section>
      </div>
    </>
  );
}
