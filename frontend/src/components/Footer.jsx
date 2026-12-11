import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { APP_NAME } from '../api/client.js';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div>
          <div className="brand">
            <span className="brand-mark"><BookOpen size={18} /></span>
            <span className="brand-text">
              {APP_NAME === 'KitabGhar' ? <>Kitab<em>Ghar</em></> : APP_NAME}
            </span>
          </div>
          <p className="muted small">A calm corner of the internet for readers, authors and publishers.</p>
        </div>
        <div className="footer-links">
          <Link to="/browse">Browse books</Link>
          <Link to="/register">Become an author</Link>
          <Link to="/library">My library</Link>
        </div>
        <div className="footer-meta">
          <p className="muted small">© {new Date().getFullYear()} {APP_NAME}. Happy reading.</p>
          <p className="muted small footer-credit">Design and Developed by Suman Sett</p>
        </div>
      </div>
    </footer>
  );
}
