import { useCallback, useEffect, useState } from 'react';
import http from '../services/http.js';

// Small helper: fetch a paginated admin list and re-fetch when filters change
export default function usePaged(url, filters = {}, key = 'items') {
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ rows: [], pages: 1, total: 0, loading: true });
  const sig = JSON.stringify(filters);

  useEffect(() => setPage(1), [sig]);

  const load = useCallback(() => {
    setState((s) => ({ ...s, loading: true }));
    http
      .get(url, { params: { ...JSON.parse(sig), page } })
      .then((r) => setState({ rows: r.data[key], pages: r.data.pages, total: r.data.total, loading: false }))
      .catch(() => setState((s) => ({ ...s, loading: false })));
  }, [url, sig, page, key]);

  useEffect(() => { load(); }, [load]);

  return { ...state, page, setPage, reload: load };
}
