import { Link } from 'react-router-dom';
import BookCover from './BookCover.jsx';
import Stars from './Stars.jsx';
import { money } from '../api/client.js';

export default function BookCard({ book }) {
  return (
    <Link to={`/book/${book._id}`} className="book-card">
      <BookCover book={book} />
      <div className="book-card-body">
        <h3 title={book.title}>{book.title}</h3>
        <p className="muted">{book.author}</p>
        <div className="book-card-meta">
          <Stars value={book.ratingAvg} count={book.ratingCount} small />
          <span className={`price ${book.price === 0 ? 'free' : ''}`}>{money(book.price)}</span>
        </div>
      </div>
    </Link>
  );
}
