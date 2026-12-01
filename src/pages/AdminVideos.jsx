import { useMemo, useState } from 'react';
import { Link2, Pencil, Plus, Trash2, Undo2 } from 'lucide-react';
import Button from '../components/common/Button';
import SearchInput from '../components/common/SearchInput';
import AdminRecordEditor from './AdminRecordEditor';
import { Modal, field } from './adminUi';
import { SCHEMAS } from './adminSchema';
import { BASE_DATA } from '../services/archiveService';
import { deleteRecord, restoreRecord, saveRecord } from './adminOps';
import { fetchVideoInfo } from '../services/adminService';
import { getWatchUrl } from '../services/youtubeService';

const thumb = (v) => v.thumbnail && /^https?:/.test(v.thumbnail) ? v.thumbnail : `https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`;

export default function AdminVideos({ ov, lists, baseIds, commit, busy, setMsg }) {
  const schema = SCHEMAS.videos;
  const vc = ov.c.videos;
  const [q, setQ] = useState('');
  const [creator, setCreator] = useState('all');
  const [arc, setArc] = useState('all');
  const [source, setSource] = useState('all');
  const [sort, setSort] = useState('new');
  const [limit, setLimit] = useState(30);
  const [sel, setSel] = useState(() => new Set());
  const [editing, setEditing] = useState(null);
  const [link, setLink] = useState('');
  const [fetching, setFetching] = useState(false);
  const [showRemoved, setShowRemoved] = useState(false);
  const [bulkArc, setBulkArc] = useState('');
  const [bulkCreator, setBulkCreator] = useState('');

  const creatorName = (id) => lists.creators.find((c) => c.id === id)?.name || id || '—';
  const arcName = (id) => lists.arcs.find((a) => a.id === id)?.title || id;

  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    const list = lists.videos.filter((v) => {
      if (creator !== 'all' && v.creatorId !== creator) return false;
      if (arc === 'none' && (v.arcIds || []).length) return false;
      if (arc !== 'all' && arc !== 'none' && !(v.arcIds || []).includes(arc)) return false;
      if (source === 'mine' && !v.manual) return false;
      if (source === 'edited' && !vc.edited[v.id]) return false;
      if (source === 'auto' && !v.autoAdded) return false;
      if (n && !`${v.title} ${v.id} ${v.description || ''} ${(v.tags || []).join(' ')}`.toLowerCase().includes(n)) return false;
      return true;
    });
    const by = (k) => (a, b) => String(a[k] || '').localeCompare(String(b[k] || ''));
    const cmp = sort === 'old' ? by('uploadDate') : sort === 'title' ? by('title') : (a, b) => by('uploadDate')(b, a);
    return [...list].sort(cmp);
  }, [lists.videos, q, creator, arc, source, sort, vc.edited]);

  const toggle = (id) => setSel((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const allShownSelected = shown.length > 0 && shown.slice(0, limit).every((v) => sel.has(v.id));
  const toggleAll = () => setSel(allShownSelected ? new Set() : new Set(shown.slice(0, limit).map((v) => v.id)));

  const bulk = async (fn, ok) => {
    const byId = new Map(lists.videos.map((v) => [v.id, v]));
    let next = ov;
    [...sel].forEach((id) => { const cur = byId.get(id); if (cur) next = saveRecord(next, 'videos', fn(cur), baseIds.videos); });
    if (await commit(next, ok)) setSel(new Set());
  };
  const bulkRemove = async () => {
    if (!window.confirm(`Remove ${sel.size} videos from the app?`)) return;
    const next = [...sel].reduce((acc, id) => deleteRecord(acc, 'videos', id, baseIds.videos), ov);
    if (await commit(next, 'Removed. They are gone from the app now.')) setSel(new Set());
  };
  const removeOne = async (v) => {
    if (!window.confirm(`Remove "${v.title}" from the app?`)) return;
    await commit(deleteRecord(ov, 'videos', v.id, baseIds.videos), 'Removed. It is gone from the app now.');
  };
  const onSave = async (rec) => {
    const isNew = editing.isNew;
    if (await commit(saveRecord(ov, 'videos', rec, baseIds.videos), isNew ? 'Added. It is live now.' : 'Saved. It is live now.')) { setEditing(null); if (isNew) setLink(''); }
  };

  const fromLink = async () => {
    setFetching(true); setMsg('');
    try {
      const info = await fetchVideoInfo(link);
      if (vc.removed.includes(info.id)) { await commit(restoreRecord(ov, 'videos', info.id), 'That video was removed before. It is back.'); setLink(''); return; }
      if (lists.videos.some((v) => v.id === info.id)) { setMsg('That video is already in the app.'); return; }
      const guess = lists.creators.find((c) => (c.handle && info.authorUrl.toLowerCase().includes(c.handle.toLowerCase())) || (info.author && c.name.toLowerCase() === info.author.toLowerCase()));
      setEditing({ isNew: true, rec: { ...schema.blank(), id: info.id, title: info.title, creatorId: guess?.id || lists.creators[0]?.id || '', sourceUrl: getWatchUrl(info.id) } });
      if (!info.title) setMsg('Could not read the title from YouTube. Type it yourself.');
    } catch (e) { setMsg(e.message); }
    finally { setFetching(false); }
  };

  return (
    <div className="stack">
      <section className="card stack">
        <h3 className="card-title"><Link2 size={18} aria-hidden="true" />Add a video from its link</h3>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <input style={{ ...field, flex: '1 1 240px', width: 'auto' }} placeholder="Paste the YouTube link" value={link} onChange={(e) => setLink(e.target.value)} />
          <Button variant="primary" icon={Plus} disabled={fetching || busy || !link.trim()} onClick={fromLink}>{fetching ? 'Looking…' : 'Get video'}</Button>
        </div>
      </section>

      <section className="card stack">
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <h3 className="card-title" style={{ margin: 0 }}>All videos <span className="muted small">({shown.length} of {lists.videos.length})</span></h3>
          {vc.removed.length > 0 && <Button size="sm" icon={Undo2} onClick={() => setShowRemoved(true)}>Removed ({vc.removed.length})</Button>}
        </div>
        <SearchInput value={q} onChange={setQ} placeholder="Search title, tag or id" />
        <div style={{ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
          <select style={field} value={creator} onChange={(e) => setCreator(e.target.value)} aria-label="Creator">
            <option value="all">All creators</option>{lists.creators.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select style={field} value={arc} onChange={(e) => setArc(e.target.value)} aria-label="Category">
            <option value="all">All categories</option><option value="none">No category yet</option>{lists.arcs.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
          </select>
          <select style={field} value={source} onChange={(e) => setSource(e.target.value)} aria-label="Source">
            <option value="all">Every source</option><option value="mine">Added by me</option><option value="edited">Edited by me</option><option value="auto">Added automatically</option>
          </select>
          <select style={field} value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
            <option value="new">Newest first</option><option value="old">Oldest first</option><option value="title">By title</option>
          </select>
        </div>
        <label className="small" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input type="checkbox" checked={allShownSelected} onChange={toggleAll} />Select all shown ({Math.min(limit, shown.length)})</label>
      </section>

      {sel.size > 0 && (
        <div className="adm-bar" role="region" aria-label="Actions for the selected videos">
          <strong>{sel.size} selected</strong>
          <select style={{ ...field, width: 'auto' }} value={bulkArc} onChange={(e) => setBulkArc(e.target.value)} aria-label="Category to add"><option value="">Category…</option>{lists.arcs.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}</select>
          <Button size="sm" disabled={busy || !bulkArc} onClick={() => bulk((v) => ({ ...v, arcIds: [...new Set([...(v.arcIds || []), bulkArc])] }), 'Category added to the selected videos.')}>Add category</Button>
          <Button size="sm" disabled={busy || !bulkArc} onClick={() => bulk((v) => ({ ...v, arcIds: (v.arcIds || []).filter((a) => a !== bulkArc) }), 'Category removed from the selected videos.')}>Take it off</Button>
          <select style={{ ...field, width: 'auto' }} value={bulkCreator} onChange={(e) => setBulkCreator(e.target.value)} aria-label="Creator to set"><option value="">Creator…</option>{lists.creators.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <Button size="sm" disabled={busy || !bulkCreator} onClick={() => bulk((v) => ({ ...v, creatorId: bulkCreator }), 'Creator changed.')}>Set creator</Button>
          <Button size="sm" icon={Trash2} disabled={busy} onClick={bulkRemove}>Remove</Button>
          <Button size="sm" onClick={() => setSel(new Set())}>Clear</Button>
        </div>
      )}

      <div className="adm-grid">
        {shown.slice(0, limit).map((v) => (
          <article key={v.id} className={`adm-vcard${sel.has(v.id) ? ' sel' : ''}`}>
            <img src={thumb(v)} alt="" loading="lazy" />
            <div className="adm-vbody">
              <label className="small" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input type="checkbox" checked={sel.has(v.id)} onChange={() => toggle(v.id)} />Select</label>
              <div className="adm-vtitle">{v.title}</div>
              <div className="small muted">{creatorName(v.creatorId)} · {v.uploadDate || 'no date'}{v.duration ? ` · ${v.duration}` : ''}</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {(v.arcIds || []).map((a) => <span key={a} className="adm-chip">{arcName(a)}</span>)}
                {!(v.arcIds || []).length && <span className="adm-chip">no category</span>}
                {v.manual && <span className="adm-chip x">added by you</span>}
                {vc.edited[v.id] && <span className="adm-chip x">edited</span>}
              </div>
              <div className="row" style={{ gap: 6, marginTop: 'auto' }}>
                <Button size="sm" icon={Pencil} disabled={busy} onClick={() => setEditing({ isNew: false, rec: v })}>Edit</Button>
                <Button size="sm" icon={Trash2} disabled={busy} onClick={() => removeOne(v)}>Remove</Button>
              </div>
            </div>
          </article>
        ))}
      </div>
      {!shown.length && <p className="muted">No videos match these filters.</p>}
      {shown.length > limit && <div><Button onClick={() => setLimit(limit + 30)}>Show more ({shown.length - limit} left)</Button></div>}

      {editing && <AdminRecordEditor name="videos" schema={schema} initial={editing.rec} isNew={editing.isNew} lists={lists} busy={busy} onSave={onSave} onClose={() => setEditing(null)} />}
      {showRemoved && (
        <Modal title="Removed videos" onClose={() => setShowRemoved(false)}>
          {vc.removed.map((id) => (
            <div key={id} className="adm-row">
              <span style={{ flex: 1 }}>{BASE_DATA.videos.find((v) => v.id === id)?.title || id}</span>
              <Button size="sm" icon={Undo2} disabled={busy} onClick={() => commit(restoreRecord(ov, 'videos', id), 'Restored.')}>Restore</Button>
            </div>
          ))}
          {!vc.removed.length && <p className="muted small">Nothing removed.</p>}
        </Modal>
      )}
    </div>
  );
}
