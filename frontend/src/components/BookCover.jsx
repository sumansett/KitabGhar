import { useEffect, useState } from 'react';
import { FILES_URL } from '../api/client.js';

const PALETTES = [
  ['#E6EFE9', '#5E8C7B'],
  ['#F7E8D4', '#B9783A'],
  ['#F3E1E0', '#B4655F'],
  ['#E4EAF5', '#5C6FA3'],
  ['#EFEAD8', '#8A7A3C'],
  ['#EADFF0', '#7C5C94'],
];

const REPLACED_COVERS = {
  '/uploads/covers/1796968901070-47bb61543866.png': '/covers/the-sky-ride.svg',
};

const TITLE_COVERS = {
  'the sky ride': '/covers/the-sky-ride.svg',
  "the lantern keeper's daughter": '/covers/lantern-keepers-daughter.jpg',
  'monsoon letters': '/covers/monsoon-letters.jpg',
  'a short atlas of quiet places': '/covers/short-atlas-quiet-places.jpg',
  'spice routes at home': '/covers/spice-routes-at-home.jpg',
  'the calm mind workbook': '/covers/calm-mind-workbook.svg',
  'code like a craftsperson': '/covers/code-like-craftsperson.svg',
  'little rivers of time': '/covers/little-rivers-of-time.jpg',
  'the quiet equation': '/covers/quiet-equation.jpg',
  'paper kites over jaipur': '/covers/paper-kites-jaipur.jpg',
  'founders on foot': '/covers/founders-on-foot.jpg',
  'verses for slow evenings': '/covers/verses-slow-evenings.jpg',
  'the last printing press': '/covers/last-printing-press.jpg',
  'draft: the salt road': '/covers/draft-salt-road.svg',
};

const CATEGORY_COVERS = {
  fiction: '/covers/last-printing-press.jpg',
  travel: '/covers/short-atlas-quiet-places.jpg',
  cooking: '/covers/spice-routes-at-home.jpg',
  'self-help': '/covers/calm-mind-workbook.svg',
  technology: '/covers/code-like-craftsperson.svg',
  history: '/covers/little-rivers-of-time.jpg',
  science: '/covers/quiet-equation.jpg',
  children: '/covers/paper-kites-jaipur.jpg',
  business: '/covers/founders-on-foot.jpg',
  poetry: '/covers/verses-slow-evenings.jpg',
};

const hash = (s = '') => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

// Uses uploaded cover when available, then per-book / genre artwork, then typographic fallback.
export default function BookCover({ book, size = 'md' }) {
  const [imgError, setImgError] = useState(false);

  const key = (book.title || '').trim().toLowerCase();
  const catKey = (book.category || '').trim().toLowerCase();
  const presetSrc = TITLE_COVERS[key] || CATEGORY_COVERS[catKey];
  const rawCover = REPLACED_COVERS[book.coverUrl] || book.coverUrl;

  const uploadedSrc = rawCover
    ? rawCover.startsWith('http') || rawCover.startsWith('data:') || rawCover.startsWith('/covers/')
      ? rawCover
      : `${FILES_URL}${rawCover}`
    : '';

  const src = !imgError && uploadedSrc ? uploadedSrc : presetSrc;

  useEffect(() => {
    setImgError(false);
  }, [book.coverUrl, book.title]);

  if (src) {
    return (
      <div className={`cover cover-${size}`}>
        <img
          src={src}
          alt={`Cover of ${book.title}`}
          loading="lazy"
          onError={() => {
            if (uploadedSrc && !imgError) setImgError(true);
          }}
        />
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
