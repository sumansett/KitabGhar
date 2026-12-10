import { FILES_URL } from '../api/client.js';

const PALETTES = [
  ['#E6EFE9', '#5E8C7B'],
  ['#F7E8D4', '#B9783A'],
  ['#F3E1E0', '#B4655F'],
  ['#E4EAF5', '#5C6FA3'],
  ['#EFEAD8', '#8A7A3C'],
  ['#EADFF0', '#7C5C94'],
];

const hash = (s = '') => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

// Uses the uploaded cover when there is one, otherwise draws a pretty typographic cover.
export default function BookCover({ book, size = 'md' }) {
  if (book.coverUrl) {
    return (
      <div className={`cover cover-${size}`}>
        <img src={`${FILES_URL}${book.coverUrl}`} alt={`Cover of ${book.title}`} loading="lazy" />
      </div>
    );
  }
  const [bg, fg] = PALETTES[hash(book.title) % PALETTES.length];
  return (
    <div className={`cover cover-${size}`} style={{ background: bg, color: fg }} aria-label={`Cover of ${book.title}`}>
      <div className="cover-inner" style={{ borderColor: fg }}>
        <span className="cover-title">{book.title}</span>
        <span className="cover-rule" style={{ background: fg }} />
        <span className="cover-author">{book.author}</span>
      </div>
    </div>
  );
}
