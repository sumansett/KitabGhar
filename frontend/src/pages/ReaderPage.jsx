import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Bookmark, Download, ExternalLink, List, NotebookPen, Volume2, X } from 'lucide-react';
import api, { errMsg } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';

const SETTINGS_KEY = 'kg_reader_settings';
const defaults = { theme: 'paper', size: 19, font: 'serif' };
const loadSettings = () => {
  try { return { ...defaults, ...JSON.parse(localStorage.getItem(SETTINGS_KEY)) }; } catch { return defaults; }
};

const blobErrMsg = async (e) => {
  if (e?.response?.data instanceof Blob) {
    try {
      const txt = await e.response.data.text();
      const parsed = JSON.parse(txt);
      if (parsed?.message) return parsed.message;
    } catch { /* fallback */ }
  }
  return errMsg(e);
};

export default function ReaderPage() {
  const { id } = useParams();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [chapter, setChapter] = useState(0);
  const [progress, setProgress] = useState({ bookmarks: [], notes: [] });
  const [settings, setSettings] = useState(loadSettings);
  const [panel, setPanel] = useState(null); // 'chapters' | 'notes' | 'settings' | null
  const [noteText, setNoteText] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [fileUrl, setFileUrl] = useState('');
  const [fileError, setFileError] = useState('');
  const [fileProgress, setFileProgress] = useState(null);
  const bodyRef = useRef(null);
  const timer = useRef(null);
  const percentRef = useRef(0);

  const loadPdfBlob = useCallback(async (bookInfo, signal) => {
    setFileError('');
    setFileProgress(0);
    try {
      const f = await api.get(`/books/${id}/download?inline=1`, {
        responseType: 'blob',
        signal,
        onDownloadProgress: (evt) => {
          if (evt.total) setFileProgress(Math.min(100, Math.round((evt.loaded / evt.total) * 100)));
        },
      });
      const mime = bookInfo.format === 'PDF' ? 'application/pdf' : (f.data.type || 'application/octet-stream');
      const blob = new Blob([f.data], { type: mime });
      setFileUrl(URL.createObjectURL(blob));
    } catch (e) {
      if (e?.code === 'ERR_CANCELED') return;
      setFileError(await blobErrMsg(e));
    } finally {
      setFileProgress(null);
    }
  }, [id]);

  /* ---- load ---- */
  useEffect(() => {
    const ac = new AbortController();
    setFileUrl('');
    setFileError('');
    api.get(`/books/${id}/read`, { signal: ac.signal })
      .then((r) => {
        setData(r.data);
        setProgress(r.data.progress);
        setChapter(Math.min(r.data.progress.position || 0, Math.max(0, r.data.chapters.length - 1)));
        percentRef.current = r.data.progress.percent || 0;
        // File-only PDF books: fetch securely as a blob with progress and error handling
        if (!r.data.chapters.length && r.data.book.format === 'PDF' && r.data.book.hasFile) {
          loadPdfBlob(r.data.book, ac.signal);
        }
      })
      .catch((e) => {
        if (e?.code !== 'ERR_CANCELED') setError(errMsg(e));
      });
    return () => {
      ac.abort();
      window.speechSynthesis?.cancel();
    };
  }, [id, loadPdfBlob]);

  useEffect(() => () => fileUrl && URL.revokeObjectURL(fileUrl), [fileUrl]);
  useEffect(() => { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* ignore */ } }, [settings]);

  /* ---- progress saving (debounced) ---- */
  const total = data?.chapters.length || 0;
  const save = useCallback((ch, fraction) => {
    if (!total) return;
    const percent = Math.min(100, Math.round(((ch + fraction) / total) * 100));
    percentRef.current = percent;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => api.put(`/library/${id}/progress`, { percent, position: ch }).catch(() => {}), 1200);
  }, [id, total]);

  const onScroll = () => {
    const el = bodyRef.current;
    if (!el) return;
    const max = el.scrollHeight - el.clientHeight;
    save(chapter, max > 0 ? el.scrollTop / max : 1);
  };

  const initialised = useRef(false);
  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
    window.speechSynthesis?.cancel();
    setSpeaking(false);
    if (!total) return undefined;
    // Don't overwrite the saved percentage just because the book was opened
    if (!initialised.current) initialised.current = true;
    else save(chapter, 0);
    return () => clearTimeout(timer.current);
  }, [chapter, total, save]);

  /* ---- actions ---- */
  const go = (n) => setChapter((c) => Math.min(total - 1, Math.max(0, c + n)));
  const set = (patch) => setSettings((s) => ({ ...s, ...patch }));

  const toggleSpeech = () => {
    const synth = window.speechSynthesis;
    if (!synth) return toast.error('Text-to-speech is not supported in this browser.');
    if (speaking) { synth.cancel(); return setSpeaking(false); }
    const u = new SpeechSynthesisUtterance(data.chapters[chapter].text);
    u.onend = () => setSpeaking(false);
    synth.speak(u);
    setSpeaking(true);
  };

  const addBookmark = async () => {
    try {
      const r = await api.post(`/library/${id}/bookmarks`, { chapter, label: data.chapters[chapter]?.title });
      setProgress(r.data.progress);
      toast.success('Bookmarked');
    } catch (e) { toast.error(errMsg(e)); }
  };
  const removeBookmark = async (itemId) => setProgress((await api.delete(`/library/${id}/bookmarks/${itemId}`)).data.progress);

  const addNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    try {
      const r = await api.post(`/library/${id}/notes`, { chapter, text: noteText });
      setProgress(r.data.progress);
      setNoteText('');
    } catch (err) { toast.error(errMsg(err)); }
  };
  const removeNote = async (itemId) => setProgress((await api.delete(`/library/${id}/notes/${itemId}`)).data.progress);

  const downloadFile = async () => {
    try {
      const res = await api.get(`/books/${id}/download`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const ext = (data.book.downloadExt || (data.book.format === 'TEXT' ? 'txt' : data.book.format)).toLowerCase();
      const a = document.createElement('a');
      a.href = url; a.download = data.book.fileName || `${data.book.title}.${ext}`; a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  /* ---- render ---- */
  if (error) return <div className="container center-pad"><h2>{error}</h2><Link to={`/book/${id}`}>← Back to book</Link></div>;
  if (!data) return <div className="container center-pad muted">Opening your book…</div>;

  const current = data.chapters[chapter];
  const percent = total ? Math.round(((chapter + 1) / total) * 100) : 0;

  return (
    <div className={`reader theme-${settings.theme}`}>
      <div className="reader-bar">
        <Link to="/library" className="reader-btn" aria-label="Back to library"><ArrowLeft size={18} /></Link>
        <div className="reader-title">
          <strong>{data.book.title}</strong>
          {current && <span>{current.title}</span>}
        </div>
        <div className="reader-tools">
          {total > 0 && <button className="reader-btn" onClick={() => setPanel(panel === 'chapters' ? null : 'chapters')} title="Contents"><List size={18} /></button>}
          {total > 0 && <button className="reader-btn" onClick={addBookmark} title="Bookmark this chapter"><Bookmark size={18} /></button>}
          {total > 0 && <button className="reader-btn" onClick={() => setPanel(panel === 'notes' ? null : 'notes')} title="Bookmarks & notes"><NotebookPen size={18} /></button>}
          {total > 0 && <button className={`reader-btn ${speaking ? 'on' : ''}`} onClick={toggleSpeech} title="Read aloud"><Volume2 size={18} /></button>}
          {(data.book.canDownload || data.book.hasFile || total > 0) && (
            <button className="reader-btn" onClick={downloadFile} title={`Download ${data.book.downloadExt || (data.book.format === 'TEXT' ? 'TXT' : data.book.format)}`}>
              <Download size={18} />
            </button>
          )}
          {fileUrl && (
            <a className="reader-btn" href={fileUrl} target="_blank" rel="noopener noreferrer" title="Open PDF in new tab">
              <ExternalLink size={18} />
            </a>
          )}
          <button className="reader-btn" onClick={() => setPanel(panel === 'settings' ? null : 'settings')} title="Appearance">Aa</button>
        </div>
      </div>
      <div className="reader-progress"><span style={{ width: `${total ? percent : 0}%` }} /></div>

      <div className="reader-main">
        <div className="reader-body" ref={bodyRef} onScroll={onScroll}>
          {current ? (
            <article className={`reader-text font-${settings.font}`} style={{ fontSize: settings.size }}>
              <h2>{current.title}</h2>
              {current.text.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}
              <div className="reader-nav">
                <button className="btn btn-ghost" disabled={chapter === 0} onClick={() => go(-1)}>← Previous</button>
                <span className="muted small">{chapter + 1} / {total}</span>
                <button className="btn btn-primary" disabled={chapter === total - 1} onClick={() => go(1)}>{chapter === total - 1 ? 'The end' : 'Next chapter →'}</button>
              </div>
            </article>
          ) : data.book.format === 'PDF' && fileUrl ? (
            <iframe title="PDF reader" src={fileUrl} className="pdf-frame" />
          ) : data.book.fileMissing ? (
            <div className="center-pad reader-text">
              <h2>{data.book.title}</h2>
              <p className="muted">
                The uploaded {data.book.format} file for this book is no longer available on the server.
                Please re-upload the book file in Author Studio or Admin so it is saved in cloud storage.
              </p>
            </div>
          ) : data.book.hasFile ? (
            <div className="center-pad reader-text">
              <h2>{data.book.title}</h2>
              {fileError ? (
                <>
                  <p className="muted">{fileError}</p>
                  <button className="btn btn-primary" onClick={() => loadPdfBlob(data.book)}>Retry loading PDF</button>
                </>
              ) : (
                <p className="muted">
                  {data.book.format === 'PDF'
                    ? (fileProgress !== null && fileProgress > 0 ? `Loading PDF… ${fileProgress}%` : 'Loading PDF…')
                    : `${data.book.format} files open in your device's reading app.`}
                </p>
              )}
              {data.book.format !== 'PDF' && <button className="btn btn-primary" onClick={downloadFile}><Download size={16} /> Download {data.book.format}</button>}
            </div>
          ) : (
            <p className="center-pad muted">This book has no readable content yet.</p>
          )}
        </div>

        {panel && (
          <aside className="reader-panel">
            <button className="panel-close" onClick={() => setPanel(null)} aria-label="Close panel"><X size={16} /></button>

            {panel === 'chapters' && (
              <>
                <h3>Contents</h3>
                <ol className="toc">
                  {data.chapters.map((c, i) => (
                    <li key={i}><button className={i === chapter ? 'active' : ''} onClick={() => { setChapter(i); setPanel(null); }}>{c.title}</button></li>
                  ))}
                </ol>
              </>
            )}

            {panel === 'notes' && (
              <>
                <h3>Bookmarks</h3>
                {progress.bookmarks?.length ? progress.bookmarks.map((b) => (
                  <div key={b._id} className="panel-item">
                    <button onClick={() => { setChapter(b.chapter); setPanel(null); }}>{b.label || `Chapter ${b.chapter + 1}`}</button>
                    <button className="x" onClick={() => removeBookmark(b._id)} aria-label="Remove bookmark"><X size={14} /></button>
                  </div>
                )) : <p className="muted small">No bookmarks yet. Use the bookmark icon above to add one.</p>}

                <h3>Notes</h3>
                <form onSubmit={addNote}>
                  <textarea rows="3" value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder={`Add a note for “${current?.title || 'this chapter'}”`} />
                  <button className="btn btn-sm btn-primary">Save note</button>
                </form>
                {progress.notes?.map((n) => (
                  <div key={n._id} className="panel-note">
                    <span className="small muted">{data.chapters[n.chapter]?.title}</span>
                    <p>{n.text}</p>
                    <button className="x" onClick={() => removeNote(n._id)}>Delete</button>
                  </div>
                ))}
              </>
            )}

            {panel === 'settings' && (
              <>
                <h3>Appearance</h3>
                <label>Theme</label>
                <div className="seg">
                  {[['paper', 'Paper'], ['sepia', 'Sepia'], ['mint', 'Mint'], ['night', 'Night']].map(([k, l]) => (
                    <button key={k} className={settings.theme === k ? 'active' : ''} onClick={() => set({ theme: k })}>{l}</button>
                  ))}
                </div>
                <label>Text size</label>
                <div className="seg">
                  <button onClick={() => set({ size: Math.max(14, settings.size - 1) })}>A−</button>
                  <span className="seg-val">{settings.size}px</span>
                  <button onClick={() => set({ size: Math.min(30, settings.size + 1) })}>A+</button>
                </div>
                <label>Typeface</label>
                <div className="seg">
                  <button className={settings.font === 'serif' ? 'active' : ''} onClick={() => set({ font: 'serif' })}>Merriweather</button>
                  <button className={settings.font === 'sans' ? 'active' : ''} onClick={() => set({ font: 'sans' })}>Open Sans</button>
                </div>
              </>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
