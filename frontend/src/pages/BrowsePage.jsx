import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api, { errMsg } from '../api/client.js';
import BookCard from '../components/BookCard.jsx';

export default function BrowsePage() {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState({ books: [], total: 0, pages: 1 });
  const [cats, setCats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState(params.get('search') || '');

  const get = (k, d = '') => params.get(k) || d;
  const set = (k, v) => {
    const next = new URLSearchParams(params);
    v ? next.set(k, v) : next.delete(k);
    if (k !== 'page') next.delete('page');
    setParams(next);
  };

  useEffect(() => {
    api.get('/books/categories').then((r) => setCats(r.data.categories || [])).catch(() => {});
  }, []);
  useEffect(() => setSearch(params.get('search') || ''), [params]);

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .get('/books', { params: Object.fromEntries(params) })
      .then((r) => setData({ books: r.data?.books || [], total: r.data?.total || 0, pages: r.data?.pages || 1 }))
      .catch((e) => setError(errMsg(e)))
      .finally(() => setLoading(false));
  }, [params]);

  const page = Number(get('page', 1));

  return (
    <div className="container">
      <div className="page-head">
        <h1>Browse books</h1>
        <p className="muted">{data.total} {data.total === 1 ? 'book' : 'books'} found</p>
      </div>

      <div className="browse-layout">
        <aside className="filters">
          <div className="filters-head">
            <h2>Filters</h2>
            <button type="button" className="filters-reset" onClick={() => { setParams({}); setSearch(''); }}>Reset</button>
          </div>

          <form className="filters-group" onSubmit={(e) => { e.preventDefault(); set('search', search.trim()); }}>
            <label>Search</label>
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Title, author, topic" />
          </form>

          <div className="filters-group">
            <label>Category</label>
            <select value={get('category')} onChange={(e) => set('category', e.target.value)}>
              <option value="">All categories</option>
              {cats.map((c) => <option key={c.name} value={c.name}>{c.name} ({c.count})</option>)}
            </select>
          </div>

          <div className="filters-group">
            <label>Format</label>
            <select value={get('format')} onChange={(e) => set('format', e.target.value)}>
              <option value="">Any format</option>
              {['EPUB', 'PDF', 'MOBI', 'TEXT'].map((f) => <option key={f}>{f}</option>)}
            </select>
          </div>

          <div className="filters-group">
            <label>Sort by</label>
            <select value={get('sort', 'newest')} onChange={(e) => set('sort', e.target.value)}>
              <option value="newest">Newest</option>
              <option value="popular">Most popular</option>
              <option value="rating">Top rated</option>
              <option value="priceAsc">Price: low to high</option>
              <option value="priceDesc">Price: high to low</option>
            </select>
          </div>

          <label className="check">
            <input type="checkbox" checked={get('free') === 'true'} onChange={(e) => set('free', e.target.checked ? 'true' : '')} />
            <span>Free books only</span>
          </label>

          <button type="button" className="btn btn-ghost btn-sm btn-block filters-clear" onClick={() => { setParams({}); setSearch(''); }}>Clear filters</button>
        </aside>

        <section>
          {loading ? (
            <p className="center-pad muted">Searching the shelves…</p>
          ) : error ? (
            <div className="alert">{error}</div>
          ) : data.books.length === 0 ? (
            <div className="empty"><h3>Nothing matched</h3><p className="muted">Try a different word or clear the filters.</p></div>
          ) : (
            <div className="grid grid-3">{data.books.map((b) => <BookCard key={b._id} book={b} />)}</div>
          )}

          {data.pages > 1 && (
            <div className="pager">
              <button className="btn btn-ghost" disabled={page <= 1} onClick={() => set('page', String(page - 1))}>← Prev</button>
              <span className="muted">Page {page} of {data.pages}</span>
              <button className="btn btn-ghost" disabled={page >= data.pages} onClick={() => set('page', String(page + 1))}>Next →</button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
