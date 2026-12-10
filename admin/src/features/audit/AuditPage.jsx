import { fmtDateTime } from '../../shared/services/http.js';
import usePaged from '../../shared/hooks/usePaged.js';
import Pager from '../../shared/components/Pager.jsx';

export default function AuditPage() {
  const { rows, loading, page, pages, total, setPage } = usePaged('/admin/audit', {}, 'logs');
  return (
    <>
      <div className="page-title"><h1>Audit log</h1><p className="muted">{total} recorded admin actions (latest 20 kept)</p></div>
      <div className="panel table-panel">
        <table>
          <thead><tr><th>When</th><th>Admin</th><th>Action</th><th>Target</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan="4" className="muted">Loading…</td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan="4" className="muted">No actions recorded yet.</td></tr>}
            {rows.map((l) => (
              <tr key={l._id}>
                <td>{fmtDateTime(l.createdAt)}</td>
                <td>{l.admin?.name || '—'}</td>
                <td><span className="pill">{l.action}</span></td>
                <td>{l.target}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} pages={pages} onChange={setPage} />
    </>
  );
}
