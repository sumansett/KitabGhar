import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import http, { errMsg } from '../../shared/services/http.js';
import { useToast } from '../../shared/components/Toast.jsx';

const DEFAULT_CATEGORIES = ['Fiction', 'Non-fiction', 'Self-Help', 'Technology', 'Science', 'History', 'Business', 'Cooking', 'Travel', 'Poetry', 'Children', 'Education', 'General'];

export default function AddBookPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [addingCat, setAddingCat] = useState(false);
  const [newCat, setNewCat] = useState('');
  const [savingCat, setSavingCat] = useState(false);
  const [form, setForm] = useState({ title: '', author: '', description: '', category: 'Fiction', price: 0, language: 'English', pages: '', isbn: '', tags: '', textContent: '' });
  const [cover, setCover] = useState(null);
  const [file, setFile] = useState(null);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  useEffect(() => {
    http.get('/books/categories')
      .then((r) => {
        if (r.data?.allCategories?.length) setCategories(r.data.allCategories);
      })
      .catch(() => {});
  }, []);

  const createCategory = async () => {
    const name = newCat.trim();
    if (!name) return;
    setSavingCat(true);
    try {
      const { data } = await http.post('/admin/categories', { name });
      const savedName = data.category.name;
      setCategories((prev) => (prev.some((c) => c.toLowerCase() === savedName.toLowerCase()) ? prev : [...prev, savedName]));
      setForm((f) => ({ ...f, category: savedName }));
      setNewCat('');
      setAddingCat(false);
      toast.success(data.existed ? `Selected "${savedName}"` : `Category "${savedName}" added`);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setSavingCat(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (cover) fd.append('cover', cover);
      if (file) fd.append('file', file);
      await http.post('/books', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Book published');
      navigate('/books');
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-title"><h1>Add a book</h1><p className="muted">Books added by admins are published immediately.</p></div>
      <form className="panel form" onSubmit={submit}>
        <div className="form-grid">
          <label className="span2">Title<input required value={form.title} onChange={set('title')} /></label>
          <label>Author<input required value={form.author} onChange={set('author')} /></label>
          <div className="field">
            <span className="field-label">Category</span>
            <div className="inline-field">
              <select value={form.category} onChange={set('category')}>
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <button
                type="button"
                className="btn"
                onClick={() => setAddingCat((v) => !v)}
                title="Add new category"
              >
                <Plus size={15} /> Add
              </button>
            </div>
            {addingCat && (
              <div className="inline-add">
                <input
                  value={newCat}
                  onChange={(e) => setNewCat(e.target.value)}
                  placeholder="New category name"
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); createCategory(); } }}
                />
                <button type="button" className="btn btn-primary btn-sm" disabled={savingCat || !newCat.trim()} onClick={createCategory}>
                  {savingCat ? 'Saving…' : 'Save'}
                </button>
                <button type="button" className="btn btn-sm" onClick={() => { setAddingCat(false); setNewCat(''); }}>
                  Cancel
                </button>
              </div>
            )}
          </div>
          <label>Price (0 = free)<input type="number" min="0" value={form.price} onChange={set('price')} /></label>
          <label>Language<input value={form.language} onChange={set('language')} /></label>
          <label>Pages<input type="number" min="0" value={form.pages} onChange={set('pages')} /></label>
          <label>International Standard Book Number (ISBN)<input value={form.isbn} onChange={set('isbn')} /></label>
          <label className="span2">Genres (comma separated)<input value={form.tags} onChange={set('tags')} placeholder="mystery, family, coast" /></label>
          <label className="span2">Description<textarea rows="4" value={form.description} onChange={set('description')} /></label>
          <label>Cover image<input type="file" accept=".jpg,.jpeg,.png,.webp" onChange={(e) => setCover(e.target.files[0])} /></label>
          <label>Book file (EPUB / PDF / MOBI / TXT)<input type="file" accept=".epub,.pdf,.mobi,.txt" onChange={(e) => setFile(e.target.files[0])} /></label>
          <label className="span2">Or paste text (use “## Chapter title” lines)<textarea rows="7" value={form.textContent} onChange={set('textContent')} /></label>
        </div>
        <div className="actions end">
          <button type="button" className="btn" onClick={() => navigate('/books')}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Publishing…' : 'Publish book'}</button>
        </div>
      </form>
    </>
  );
}
