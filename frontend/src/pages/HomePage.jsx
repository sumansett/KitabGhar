import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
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
          <div className="hero-art" aria-hidden="true">
            <div className="hero-stage">
              <svg className="hero-svg" viewBox="0 0 360 340" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="archBg" x1="180" y1="20" x2="180" y2="320" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#EAD7B7" />
                    <stop offset="100%" stopColor="#F6ECD9" />
                  </linearGradient>
                  <linearGradient id="sunBeam" x1="255" y1="55" x2="95" y2="275" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#C59B49" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#C59B49" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="goldOrb" x1="230" y1="45" x2="285" y2="105" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#E4C47D" />
                    <stop offset="100%" stopColor="#B88B38" />
                  </linearGradient>
                  <linearGradient id="coverGrad" x1="70" y1="180" x2="290" y2="290" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#74523A" />
                    <stop offset="100%" stopColor="#4A3020" />
                  </linearGradient>
                </defs>

                {/* Architectural window arch */}
                <path d="M52 156C52 85.3 109.3 28 180 28C250.7 28 308 85.3 308 156V294C308 305 299 314 288 314H72C61 314 52 305 52 294V156Z" fill="url(#archBg)" stroke="#C59B49" strokeOpacity="0.45" strokeWidth="1.5" />
                <path d="M66 158C66 95 117 44 180 44C243 44 294 95 294 158V286C294 293.7 287.7 300 280 300H80C72.3 300 66 293.7 66 286V158Z" stroke="#FAF2E4" strokeWidth="1.5" />

                {/* Sun orb & warm light beam */}
                <circle cx="256" cy="78" r="28" fill="url(#goldOrb)" />
                <polygon points="242,98 278,94 176,275 88,248" fill="url(#sunBeam)" />

                {/* Subtle botanical stem behind book */}
                <path d="M126 178C124 142 135 110 156 84" stroke="#8C6642" strokeOpacity="0.42" strokeWidth="2" strokeLinecap="round" />
                <ellipse cx="144" cy="112" rx="14" ry="6" transform="rotate(-32 144 112)" fill="#C59B49" fillOpacity="0.42" />
                <ellipse cx="127" cy="136" rx="13" ry="5.5" transform="rotate(24 127 136)" fill="#8C6642" fillOpacity="0.28" />
                <ellipse cx="146" cy="148" rx="12" ry="5" transform="rotate(-24 146 148)" fill="#C59B49" fillOpacity="0.34" />

                {/* Ground shadow */}
                <ellipse cx="180" cy="276" rx="116" ry="12" fill="#543825" fillOpacity="0.14" />

                {/* Open book base (mahogany hardcover) */}
                <path d="M62 214C62 208.5 66.5 204 72 204H172L180 212L188 204H288C293.5 204 298 208.5 298 214V268C298 273.5 293.5 278 288 278H190C184.5 278 180 281 180 281C180 281 175.5 278 170 278H72C66.5 278 62 273.5 62 268V214Z" fill="url(#coverGrad)" />

                {/* Left & right open pages */}
                <path d="M74 190C108 183 148 187 179 204V268C148 254 108 252 74 260V190Z" fill="#FAF2E1" stroke="#D7C098" strokeWidth="1.2" />
                <path d="M286 190C252 183 212 187 181 204V268C212 254 252 252 286 260V190Z" fill="#F3E5CA" stroke="#D7C098" strokeWidth="1.2" />
                <path d="M74 260C108 252 148 254 179 268H74V260Z" fill="#E6D2AE" />
                <path d="M286 260C252 252 212 254 181 268H286V260Z" fill="#DEC79F" />

                {/* Page text lines */}
                <path d="M90 206C116 202 144 204 166 214" stroke="#B69468" strokeWidth="3" strokeLinecap="round" />
                <path d="M90 220C116 216 144 218 166 227" stroke="#D2BA94" strokeWidth="2.5" strokeLinecap="round" />
                <path d="M90 233C116 229 144 231 166 240" stroke="#D2BA94" strokeWidth="2.5" strokeLinecap="round" />
                <path d="M90 246C112 243 132 244 150 250" stroke="#D2BA94" strokeWidth="2.5" strokeLinecap="round" />

                <path d="M194 214C216 204 244 202 270 206" stroke="#B69468" strokeWidth="3" strokeLinecap="round" />
                <path d="M194 227C216 218 244 216 270 220" stroke="#CDB38A" strokeWidth="2.5" strokeLinecap="round" />
                <path d="M194 240C216 231 244 229 270 233" stroke="#CDB38A" strokeWidth="2.5" strokeLinecap="round" />

                {/* Gold ribbon bookmark */}
                <path d="M181 204L194 202V292L187.5 284L181 292V204Z" fill="#C59B49" />
              </svg>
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
