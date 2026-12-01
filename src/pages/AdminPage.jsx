import { useEffect, useMemo, useState } from 'react';
import { LogIn, LogOut, Plus, Trash2, Pencil, Link2, Undo2, ShieldCheck } from 'lucide-react';
import PageContainer from '../components/layout/PageContainer';
import Button from '../components/common/Button';
import SearchInput from '../components/common/SearchInput';
import useArchive from '../hooks/useArchive';
import useDocumentTitle from '../hooks/useDocumentTitle';
import videosRaw from '../data/videos.json';
import { EMPTY, adminAvailable, fetchVideoInfo, getIdToken, loadOverrides, saveOverrides, signIn, signOutUser, watchUser } from '../services/adminService';
import { getWatchUrl } from '../services/youtubeService';

const field = { width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border-strong)', background: 'var(--elevated)', color: 'var(--text)', font: 'inherit' };
const label = { display: 'grid', gap: 4, fontSize: 13, color: 'var(--text-2)' };
const today = () => new Date().toISOString().slice(0, 10);
const thumb = (id) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;

function ArcPicker({ arcs, value, onChange }) {
  const toggle = (id) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  return (
    <div style={{ maxHeight: 150, overflow: 'auto', display: 'flex', flexWrap: 'wrap', gap: 6, padding: 8, border: '1px solid var(--border)', borderRadius: 8 }}>
      {arcs.map((a) => (
        <button key={a.id} type="button" className={`chip${value.includes(a.id) ? ' is-active' : ''}`} onClick={() => toggle(a.id)}
          style={value.includes(a.id) ? { borderColor: 'var(--gold)', color: 'var(--gold-bright)' } : undefined}>{a.title}</button>
      ))}
    </div>
  );
}

function VideoForm({ archive, initial, onSubmit, onCancel, submitLabel, busy }) {
  const [f, setF] = useState(initial);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  return (
    <div className="stack" style={{ gap: 10 }}>
      <label style={label}>Title<input style={field} value={f.title} onChange={(e) => set('title', e.target.value)} /></label>
      <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
        <label style={label}>Creator
          <select style={field} value={f.creatorId} onChange={(e) => set('creatorId', e.target.value)}>
            {archive.creators.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label style={label}>Upload date<input style={field} type="date" value={f.uploadDate} onChange={(e) => set('uploadDate', e.target.value)} /></label>
        <label style={label}>Length (like 24:10)<input style={field} value={f.duration} onChange={(e) => set('duration', e.target.value)} /></label>
      </div>
      <div style={label}>Story arcs (optional)<ArcPicker arcs={archive.arcs} value={f.arcIds} onChange={(v) => set('arcIds', v)} /></div>
      <label style={label}>Description (optional)<textarea style={{ ...field, minHeight: 70 }} value={f.description} onChange={(e) => set('description', e.target.value)} /></label>
      <div className="row" style={{ gap: 8 }}>
        <Button variant="primary" icon={Plus} disabled={busy || !f.title.trim()} onClick={() => onSubmit(f)}>{submitLabel}</Button>
        {onCancel && <Button onClick={onCancel}>Cancel</Button>}
      </div>
    </div>
  );
}

export default function AdminPage() {
  useDocumentTitle('Owner tools');
  const archive = useArchive();
  const [user, setUser] = useState(undefined);        // undefined = checking, null = signed out
  const [ov, setOv] = useState(EMPTY);
  const [link, setLink] = useState('');
  const [draft, setDraft] = useState(null);           // a video being added
  const [editId, setEditId] = useState(null);
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let off = () => {};
    watchUser(setUser).then((u) => { off = u; }).catch(() => setUser(null));
    loadOverrides().then((o) => { if (o) setOv(o); });
    return () => off();
  }, []);

  const baseTitle = useMemo(() => Object.fromEntries(videosRaw.map((v) => [v.id, v.title])), []);
  const matches = useMemo(() => {
    const n = q.trim().toLowerCase();
    const list = n ? archive.videos.filter((v) => `${v.title} ${v.id}`.toLowerCase().includes(n)) : archive.videos;
    return list.slice(0, 40);
  }, [archive.videos, q]);
  const creatorOf = (id) => archive.index.creators[id]?.name || id;

  const commit = async (next, ok) => {
    setBusy(true); setMsg('');
    try { await saveOverrides(next, await getIdToken()); setOv(next); setMsg(ok); return true; }
    catch (e) { setMsg(e.message || 'Could not save.'); return false; }
    finally { setBusy(false); }
  };

  const fetchInfo = async () => {
    setMsg(''); setBusy(true);
    try {
      const info = await fetchVideoInfo(link);
      if (archive.index.videos[info.id]) { setMsg('That video is already in the app.'); setDraft(null); return; }
      const guess = archive.creators.find((c) => (c.handle && info.authorUrl.toLowerCase().includes(c.handle.toLowerCase())) || (info.author && c.name.toLowerCase() === info.author.toLowerCase()));
      setDraft({ id: info.id, title: info.title, creatorId: guess?.id || archive.creators[0]?.id || '', uploadDate: today(), duration: '', arcIds: [], description: '' });
      if (!info.title) setMsg('Could not read the title from YouTube. Type it yourself.');
    } catch (e) { setMsg(e.message); setDraft(null); }
    finally { setBusy(false); }
  };

  const addVideo = async (f) => {
    const video = { id: draft.id, legacyId: '', title: f.title.trim(), creatorId: f.creatorId, uploadDate: f.uploadDate || today(), duration: f.duration.trim(),
      thumbnail: '', arcIds: f.arcIds, tags: [], summaryId: null, description: f.description.trim(), sourceUrl: getWatchUrl(draft.id), verified: true, manual: true };
    const next = { ...ov, removed: ov.removed.filter((x) => x !== video.id), added: [...ov.added.filter((v) => v.id !== video.id), video] };
    if (await commit(next, 'Added. It is live now.')) { setDraft(null); setLink(''); }
  };

  const saveEdit = async (id, f) => {
    const patch = { title: f.title.trim(), creatorId: f.creatorId, uploadDate: f.uploadDate, duration: f.duration.trim(), arcIds: f.arcIds, description: f.description.trim() };
    const isAdded = ov.added.some((v) => v.id === id);
    const next = isAdded
      ? { ...ov, added: ov.added.map((v) => (v.id === id ? { ...v, ...patch } : v)) }
      : { ...ov, edited: { ...ov.edited, [id]: { ...(ov.edited[id] || {}), ...patch } } };
    if (await commit(next, 'Saved. It is live now.')) setEditId(null);
  };

  const removeVideo = async (v) => {
    if (!window.confirm(`Remove "${v.title}" from the app?`)) return;
    const isAdded = ov.added.some((x) => x.id === v.id);
    const { [v.id]: _drop, ...edited } = ov.edited;
    const next = isAdded ? { ...ov, added: ov.added.filter((x) => x.id !== v.id), edited } : { ...ov, removed: [...new Set([...ov.removed, v.id])], edited };
    await commit(next, 'Removed. It is gone from the app now.');
  };

  const restore = (id) => commit({ ...ov, removed: ov.removed.filter((x) => x !== id) }, 'Restored.');

  if (!adminAvailable()) return <PageContainer title="Owner tools"><p className="muted">Firebase is not set up in AppConfig.js yet.</p></PageContainer>;

  return (
    <PageContainer title="Owner tools" description="Add, edit or remove videos from here. Changes appear in the app right away, for everyone.">
      <section className="card stack">
        {user === undefined && <p className="muted">Checking sign-in…</p>}
        {user === null && (
          <>
            <p className="muted">Sign in with the Google account you set as the owner. Only that account can change anything.</p>
            <div><Button variant="primary" icon={LogIn} onClick={() => signIn().catch((e) => setMsg(e.message || 'Sign-in failed.'))}>Sign in with Google</Button></div>
          </>
        )}
        {user && (
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span className="small"><ShieldCheck size={16} aria-hidden="true" style={{ verticalAlign: '-3px' }} /> Signed in as {user.email}</span>
            <Button size="sm" icon={LogOut} onClick={() => signOutUser()}>Sign out</Button>
          </div>
        )}
        {msg && <p role="status" className="small" style={{ color: 'var(--gold-bright)' }}>{msg}</p>}
      </section>

      {user && (
        <>
          <section className="card stack">
            <h3 className="card-title"><Link2 size={18} aria-hidden="true" />Add a video</h3>
            <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
              <input style={{ ...field, flex: '1 1 240px', width: 'auto' }} placeholder="Paste the YouTube link" value={link} onChange={(e) => setLink(e.target.value)} />
              <Button variant="primary" disabled={busy || !link.trim()} onClick={fetchInfo}>Get video</Button>
            </div>
            {draft && (
              <>
                <div className="row" style={{ gap: 12, alignItems: 'center' }}>
                  <img src={thumb(draft.id)} alt="" width="120" height="68" style={{ borderRadius: 8, objectFit: 'cover' }} />
                  <span className="small muted">Check the details, then add it.</span>
                </div>
                <VideoForm key={draft.id} archive={archive} initial={draft} busy={busy} submitLabel="Add to the app" onSubmit={addVideo} onCancel={() => setDraft(null)} />
              </>
            )}
          </section>

          <section className="card stack">
            <h3 className="card-title"><Pencil size={18} aria-hidden="true" />Edit or remove</h3>
            <SearchInput value={q} onChange={setQ} placeholder="Search videos" />
            <div className="stack" style={{ gap: 10 }}>
              {matches.map((v) => (
                <div key={v.id} style={{ borderTop: '1px solid var(--border)', paddingTop: 10 }}>
                  <div className="row" style={{ gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                    <img src={thumb(v.id)} alt="" width="96" height="54" loading="lazy" style={{ borderRadius: 6, objectFit: 'cover' }} />
                    <div style={{ flex: '1 1 200px', minWidth: 0 }}>
                      <div style={{ fontWeight: 600 }}>{v.title}</div>
                      <div className="small muted">{creatorOf(v.creatorId)} · {v.uploadDate}{v.manual ? ' · added by you' : ''}</div>
                    </div>
                    <Button size="sm" icon={Pencil} disabled={busy} onClick={() => setEditId(editId === v.id ? null : v.id)}>Edit</Button>
                    <Button size="sm" icon={Trash2} disabled={busy} onClick={() => removeVideo(v)}>Remove</Button>
                  </div>
                  {editId === v.id && (
                    <div style={{ marginTop: 10 }}>
                      <VideoForm archive={archive} busy={busy} submitLabel="Save changes" onCancel={() => setEditId(null)} onSubmit={(f) => saveEdit(v.id, f)}
                        initial={{ title: v.title || '', creatorId: v.creatorId, uploadDate: v.uploadDate || today(), duration: v.duration || '', arcIds: v.arcIds || [], description: v.description || '' }} />
                    </div>
                  )}
                </div>
              ))}
              {!matches.length && <p className="muted small">No videos match.</p>}
              {archive.videos.length > matches.length && !q && <p className="muted small">Showing the newest {matches.length}. Use the search to find others.</p>}
            </div>
          </section>

          {ov.removed.length > 0 && (
            <section className="card stack">
              <h3 className="card-title"><Undo2 size={18} aria-hidden="true" />Removed videos</h3>
              {ov.removed.map((id) => (
                <div key={id} className="row" style={{ gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
                  <span className="small">{baseTitle[id] || id}</span>
                  <Button size="sm" icon={Undo2} disabled={busy} onClick={() => restore(id)}>Restore</Button>
                </div>
              ))}
            </section>
          )}
        </>
      )}
    </PageContainer>
  );
}
