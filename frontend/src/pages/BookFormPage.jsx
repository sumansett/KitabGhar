import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api, { errMsg } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const DEFAULT_CATEGORIES = ['Fiction', 'Non-fiction', 'Self-Help', 'Technology', 'Science', 'History', 'Business', 'Cooking', 'Travel', 'Poetry', 'Children', 'Education', 'General'];

export default function BookFormPage() {
  const { id } = useParams();
  const editing = !!id;
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [form, setForm] = useState({ title: '', author: user.name, description: '', category: 'Fiction', price: 0, language: 'English', pages: '', isbn: '', tags: '', textContent: '' });
  const [cover, setCover] = useState(null);
  const [file, setFile] = useState(null);

  useEffect(() => {
    api.get('/books/categories')
      .then((r) => { if (r.data?.allCategories?.length) setCategories(r.data.allCategories); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!editing) return;
    api.get(`/books/${id}`).then((r) => {
      const b = r.data.book;
      setForm((f) => ({ ...f, title: b.title, author: b.author, description: b.description, category: b.category, price: b.price, language: b.language, pages: b.pages || '', isbn: b.isbn || '', tags: (b.tags || []).join(', ') }));
    }).catch((e) => toast.error(errMsg(e)));
  }, [id, editing]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (cover) fd.append('cover', cover);
      if (file) fd.append('file', file);
      const cfg = { headers: { 'Content-Type': 'multipart/form-data' } };
      if (editing) await api.put(`/books/${id}`, fd, cfg);
      else await api.post('/books', fd, cfg);
      toast.success(editing ? 'Book updated' : user.role === 'admin' ? 'Book published' : 'Submitted! It will go live after admin review.');
      navigate('/author');
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container narrow">
      <div className="page-head"><h1>{editing ? 'Edit book' : 'Upload a new book'}</h1></div>
      <form className="form card" onSubmit={submit}>
        <div className="form-grid">
          <label className="span2">Title<input required value={form.title} onChange={set('title')} /></label>
          <label>Author name<input required value={form.author} onChange={set('author')} /></label>
          <label>Category
            <select value={form.category} onChange={set('category')}>{categories.map((c) => <option key={c} value={c}>{c}</option>)}</select>
          </label>
          <label>Price (₹) — 0 for free<input type="number" min="0" value={form.price} onChange={set('price')} /></label>
          <label>Language<input value={form.language} onChange={set('language')} /></label>
          <label>Pages<input type="number" min="0" value={form.pages} onChange={set('pages')} /></label>
          <label>International Standard Book Number (ISBN) (optional)<input value={form.isbn} onChange={set('isbn')} /></label>
          <label className="span2">Genres (comma separated)<input value={form.tags} onChange={set('tags')} placeholder="mystery, family, coast" /></label>
          <label className="span2">Description<textarea rows="4" maxLength={4000} value={form.description} onChange={set('description')} /></label>
          <label>Cover image (JPG / PNG / WEBP)<input type="file" accept=".jpg,.jpeg,.png,.webp" onChange={(e) => setCover(e.target.files[0])} /></label>
          <label>Book file (EPUB / PDF / MOBI / TXT)<input type="file" accept=".epub,.pdf,.mobi,.txt" onChange={(e) => setFile(e.target.files[0])} /></label>
          <label className="span2">
            Or paste the book text {editing && '(leave empty to keep the current text)'}
            <textarea rows="8" value={form.textContent} onChange={set('textContent')} placeholder={'Start each chapter with a line like:\n## Chapter 1: The Beginning\nThen write the chapter text…'} />
            <small className="muted">Pasted text is readable inside the built-in reader. Use “## Title” lines to split chapters.</small>
          </label>
        </div>
        <div className="btn-row">
          <button type="button" className="btn btn-ghost" onClick={() => navigate('/author')}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Submit book'}</button>
        </div>
      </form>
    </div>
  );
}
