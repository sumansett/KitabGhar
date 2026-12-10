import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BookOpen, Download } from 'lucide-react';
import api, { errMsg, money } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import BookCover from '../components/BookCover.jsx';
import Stars from '../components/Stars.jsx';

export default function BookDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [book, setBook] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState('');
  const [checkout, setCheckout] = useState(false);
  const [busy, setBusy] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const load = useCallback(() => {
    Promise.all([api.get(`/books/${id}`), api.get(`/books/${id}/reviews`)])
      .then(([b, r]) => {
        setBook(b.data.book);
        setReviews(r.data.reviews);
      })
      .catch((e) => setError(errMsg(e)));
  }, [id]);

  useEffect(() => { setBook(null); load(); window.scrollTo(0, 0); }, [load]);

  const buy = async () => {
    setBusy(true);
    try {
      await api.post('/orders', { bookId: id });
      toast.success('Added to your library!');
      setCheckout(false);
      load();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const startBuy = () => {
    if (!user) return navigate('/login', { state: { from: `/book/${id}` } });
    book.price === 0 ? buy() : setCheckout(true);
  };

  const submitReview = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/books/${id}/reviews`, { rating, comment });
      toast.success('Thanks for your review!');
      setComment('');
      load();
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  const download = async () => {
    try {
      const res = await api.get(`/books/${id}/download`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      const ext = (book.downloadExt || (book.format === 'TEXT' ? 'txt' : book.format)).toLowerCase();
      a.href = url;
      a.download = book.fileName || `${book.title}.${ext}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      toast.error('Could not download this file.');
    }
  };

  if (error) return <div className="container center-pad"><h2>{error}</h2><Link to="/browse">← Back to browse</Link></div>;
  if (!book) return <div className="container center-pad muted">Loading…</div>;

  const myReview = user && reviews.find((r) => r.user?._id === user.id);

  return (
    <div className="container">
      <Link to="/browse" className="back-link">← All books</Link>
      <section className="detail">
        <div className="detail-cover"><BookCover book={book} size="lg" /></div>
        <div className="detail-info">
          {book.status !== 'approved' && <span className="badge badge-warn">Status: {book.status}</span>}
          <span className="eyebrow">{book.category}</span>
          <h1>{book.title}</h1>
          <p className="by">by <strong>{book.author}</strong></p>
          <Stars value={book.ratingAvg} count={book.ratingCount} />

          <p className="desc">{book.description || 'No description provided.'}</p>

          <ul className="facts">
            <li><span>Format</span>{book.format}</li>
            <li><span>Language</span>{book.language}</li>
            {book.pages > 0 && <li><span>Pages</span>{book.pages}</li>}
            {book.isbn && <li><span>International Standard Book Number (ISBN)</span>{book.isbn}</li>}
            <li><span>Published by</span>{book.publisher?.name}</li>
          </ul>

          {book.tags?.length > 0 && <div className="tags" aria-label="Genres">{book.tags.map((t) => <span key={t} className="tag">{t}</span>)}</div>}

          <div className="buy-box">
            <div className={`big-price ${book.price === 0 ? 'free' : ''}`}>{money(book.price)}</div>
            {book.owned ? (
              <div className="btn-row">
                <Link to={`/read/${book._id}`} className="btn btn-primary"><BookOpen size={16} /> Read now</Link>
                {(book.canDownload || book.hasFile) && (
                  <button className="btn btn-ghost" onClick={download}>
                    <Download size={16} /> Download {book.downloadExt || (book.format === 'TEXT' ? 'TXT' : book.format)}
                  </button>
                )}
              </div>
            ) : (
              <button className="btn btn-primary" onClick={startBuy} disabled={busy}>
                {book.price === 0 ? 'Add to my library' : 'Buy now'}
              </button>
            )}
          </div>
        </div>
      </section>

      {book.preview && !book.owned && (
        <section className="preview">
          <h2>Free preview</h2>
          <h3 className="preview-title">{book.preview.title}</h3>
          <div className="preview-text">{book.preview.text}…</div>
          <p className="muted small">Buy this book to keep reading.</p>
        </section>
      )}

      <section className="reviews">
        <h2>Reader reviews</h2>
        {book.owned && user?.role !== 'admin' && (
          <form className="review-form" onSubmit={submitReview}>
            <strong>{myReview ? 'Update your review' : 'Rate this book'}</strong>
            <Stars value={rating} onChange={setRating} />
            <textarea rows="3" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="What did you think? (optional)" maxLength={1500} />
            <button className="btn btn-primary">Submit review</button>
          </form>
        )}
        {reviews.length === 0 ? (
          <p className="muted">No reviews yet. {book.owned ? 'Be the first!' : 'Readers who own the book can leave one.'}</p>
        ) : (
          <div className="review-list">
            {reviews.map((r) => (
              <article key={r._id} className="review">
                <div className="review-top">
                  <span className="avatar sm">{r.user?.name?.[0] || '?'}</span>
                  <div>
                    <strong>{r.user?.name || 'Reader'}</strong>
                    <div><Stars value={r.rating} small /></div>
                  </div>
                  <span className="muted small push">{new Date(r.createdAt).toLocaleDateString()}</span>
                </div>
                {r.comment && <p>{r.comment}</p>}
              </article>
            ))}
          </div>
        )}
      </section>

      {checkout && (
        <div className="modal-backdrop" onClick={() => setCheckout(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Confirm purchase</h3>
            <div className="checkout-row"><span>{book.title}</span><strong>{money(book.price)}</strong></div>
            <p className="muted small">This is a demo checkout, so no real payment is taken. A payment gateway can be connected later.</p>
            <div className="btn-row">
              <button className="btn btn-ghost" onClick={() => setCheckout(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={buy} disabled={busy}>{busy ? 'Processing…' : `Pay ${money(book.price)}`}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
