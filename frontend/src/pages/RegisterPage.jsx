import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { BookOpen, PenTool } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { errMsg } from '../api/client.js';
import Shell from '../components/AuthShell.jsx';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const initialRole = params.get('role') === 'author' ? 'author' : 'customer';
  const [form, setForm] = useState({ name: '', email: '', password: '', role: initialRole });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const u = await register(form);
      navigate(u.role === 'author' ? '/author' : '/', { replace: true });
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell title="Join KitabGhar" subtitle="Create your free account." footer={<>Already have an account? <Link to="/login">Log in</Link></>}>
      <form onSubmit={submit} className="form">
        {error && <div className="alert">{error}</div>}
        <div className="role-pick">
          <button type="button" className={form.role === 'customer' ? 'active' : ''} onClick={() => setForm({ ...form, role: 'customer' })}><BookOpen size={16} /> I want to read</button>
          <button type="button" className={form.role === 'author' ? 'active' : ''} onClick={() => setForm({ ...form, role: 'author' })}><PenTool size={16} /> I want to publish</button>
        </div>
        <label>Full name<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" /></label>
        <label>Email<input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" /></label>
        <label>Password<input type="password" required minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="new-password" placeholder="At least 6 characters" /></label>
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
      </form>
    </Shell>
  );
}
