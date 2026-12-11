import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import api, { errMsg } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import BookCard from '../components/BookCard.jsx';

function Shelf({ title, subtitle, books, to }) {
  if (!books.length) return null;
  useEffect(() => {
    if (!bookOpen) return undefined;
    const timer = setTimeout(() => setBookOpen(false), 3600);
    return () => clearTimeout(timer);
  }, [bookOpen]);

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
  const [bookOpen, setBookOpen] = useState(false);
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

  useEffect(() => {
    if (!bookOpen) return undefined;
    const timer = setTimeout(() => setBookOpen(false), 3600);
    return () => clearTimeout(timer);
  }, [bookOpen]);

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-copy">
            <h1>
              Find your next <span className="hero-story">favourite story</span>, and{' '}
              <span className="hero-anywhere">read it anywhere.</span>
            </h1>
            <p>Browse a growing shelf of eBooks, keep them in your personal library, and pick up exactly where you left off on any device.</p>
            <form
              className="hero-search"
              onSubmit={(e) => {
                e.preventDefault();
                navigate(`/browse?search=${encodeURIComponent(q)}`);
              }}
            >
              <Search size={18} className="hero-search-icon" aria-hidden="true" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by book title, author, or genre" aria-label="Search books" />
              <button className="btn btn-primary">Search</button>
            </form>
            {!user && (
              <p className="muted small">
                New here? <Link to="/register">Create a free account</Link> to start your library.
              </p>
            )}
          </div>
          <div className="hero-art">
            <div className="hero-book-wrap">
              <div
                className={`hero-book-3d ${bookOpen ? 'open' : ''}`}
                role="button"
                tabIndex={0}
                aria-label="Interactive book preview"
                onMouseEnter={() => { if (!bookOpen) setBookOpen(true); }}
                onClick={() => setBookOpen((o) => !o)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setBookOpen((o) => !o);
                  }
                }}
              >
                <div className="bk-back" />
                <div className="bk-base">
                  <div className="bk-story">
                    <span className="bk-story-ornament">KitabGhar</span>
                    <p>
                      Some stories stay beside you long after the cover closes, waiting patiently
                      to be opened again.
                    </p>
                    <span className="bk-story-num">2</span>
                  </div>
                </div>

                <div className="bk-cover">
                  <div className="bk-cover-front">
                    <span className="bk-spine" />
                    <span className="bk-gold-frame" />
                    <svg className="bk-crest" viewBox="0 0 64 64" fill="none">
                      <circle cx="32" cy="32" r="22" stroke="currentColor" strokeWidth="1.4" strokeOpacity=".6" />
                      <path d="M18 23h10a4 4 0 0 1 4 4v16a3 3 0 0 0-3-3H18V23Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                      <path d="M46 23H36a4 4 0 0 0-4 4v16a3 3 0 0 1 3-3h11V23Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                    </svg>
                    <span className="bk-ribbon" />
                  </div>
                  <div className="bk-cover-inside">
                    <div className="bk-endpaper">
                      <div className="bk-story">
                        <span className="bk-story-ch">Chapter I</span>
                        <p>
                          Under the warm brass lamp, each quiet page opened into a world of
                          faraway lanterns and gentle rain.
                        </p>
                        <span className="bk-story-num">1</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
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
