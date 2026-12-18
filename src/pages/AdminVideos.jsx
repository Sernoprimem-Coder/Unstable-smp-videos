import { useEffect, useMemo, useState } from 'react';
import { Bell, Check, ExternalLink, Film, LayoutGrid, Link2, List, Pencil, Plus, Search, Trash2, Undo2 } from 'lucide-react';
import Button from '../components/common/Button';
import AdminRecordEditor from './AdminRecordEditor';
import { Empty, Modal, Panel, field } from './adminUi';
import { SCHEMAS } from './adminSchema';
import { BASE_DATA } from '../services/archiveService';
import { deleteRecord, restoreRecord, saveRecord } from './adminOps';
import { fetchVideoInfo } from '../services/adminService';
import { getWatchUrl } from '../services/youtubeService';
import { analyzeArchiveVideo } from '../services/archiveAi';

const thumb = (v) => (v.thumbnail && /^https?:/.test(v.thumbnail) ? v.thumbnail : `https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`);

export default function AdminVideos({ ov, lists, baseIds, commit, busy, setMsg, openId, onOpened }) {
  const schema = SCHEMAS.videos;
  const vc = ov.c.videos;
  const [q, setQ] = useState('');
  const [creator, setCreator] = useState('all');
  const [arc, setArc] = useState('all');
  const [source, setSource] = useState('all');
  const [sort, setSort] = useState('new');
  const [view, setView] = useState('grid');
  const [limit, setLimit] = useState(30);
  const [sel, setSel] = useState(() => new Set());
  const [editing, setEditing] = useState(null);
  const [link, setLink] = useState('');
  const [fetching, setFetching] = useState(false);
  const [aiDraft, setAiDraft] = useState(null);
  const [aiStatus, setAiStatus] = useState('');
  const [showRemoved, setShowRemoved] = useState(false);
  const [bulkArc, setBulkArc] = useState('');
  const [bulkCreator, setBulkCreator] = useState('');

  useEffect(() => {
    if (!openId) return;
    const rec = lists.videos.find((v) => v.id === openId);
    if (rec) setEditing({ isNew: false, rec });
    onOpened?.();
  }, [openId]); // eslint-disable-line react-hooks/exhaustive-deps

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

  const noCategory = useMemo(() => lists.videos.filter((v) => !(v.arcIds || []).length).length, [lists.videos]);
  const page = shown.slice(0, limit);
  const toggle = (id) => setSel((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const allShownSelected = page.length > 0 && page.every((v) => sel.has(v.id));
  const toggleAll = () => setSel(allShownSelected ? new Set() : new Set(page.map((v) => v.id)));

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
    let next = ov;
    let video = rec;
    if (aiDraft?.videoId === rec.id) {
      const summaryId = `sum-${rec.id}`;
      video = { ...rec, summaryId, arcIds: [...new Set([...(rec.arcIds || []), ...(aiDraft.arcIds || [])])], tags: [...new Set([...(rec.tags || []), ...(aiDraft.tags || [])])] };
      const summary = {
        id: summaryId, videoId: rec.id, summary: aiDraft.summary, summaryAr: '',
        importantEvents: aiDraft.importantEvents || [], characterIds: aiDraft.characterIds || [], locationIds: [],
        auto: true, ai: true, source: 'archive-ai', aiAt: new Date().toISOString().slice(0, 10),
        moments: aiDraft.moments || [], confidence: aiDraft.confidence || 'low', aiNotes: aiDraft.notes || '',
      };
      next = saveRecord(next, 'summaries', summary, baseIds.summaries);
    }
    next = saveRecord(next, 'videos', video, baseIds.videos);
    if (await commit(next, aiDraft?.videoId === rec.id ? 'Video and AI summary saved and published.' : (isNew ? 'Added. It is live now.' : 'Saved. It is live now.'))) {
      setEditing(null); setAiDraft(null); setAiStatus(''); if (isNew) setLink('');
    }
  };

  // Queued in the saved changes; the "Update videos" job on GitHub sends it on its next run.
  const notifyAll = async (v) => {
    if (!window.confirm(`Send a notification for "${v.title}" to everyone who turned notifications on?`)) return;
    const recent = (ov.notify || []).filter((n) => Date.now() - n.at < 24 * 60 * 60 * 1000);
    const request = { rid: `${v.id}-${Date.now()}`, id: v.id, title: v.title, creatorId: v.creatorId, creator: creatorName(v.creatorId), at: Date.now() };
    await commit({ ...ov, notify: [...recent, request].slice(-20) }, 'Notification queued. It usually goes out within 5 to 10 minutes.', true);
  };

  const fromLink = async () => {
    setFetching(true); setMsg(''); setAiDraft(null); setAiStatus('Getting YouTube information…');
    try {
      const info = await fetchVideoInfo(link);
      if (vc.removed.includes(info.id)) { await commit(restoreRecord(ov, 'videos', info.id), 'That video was removed before. It is back.'); setLink(''); setAiStatus(''); return; }
      if (lists.videos.some((v) => v.id === info.id)) { setMsg('That video is already in the app.'); setAiStatus(''); return; }
      const guess = lists.creators.find((c) => (c.handle && info.authorUrl.toLowerCase().includes(c.handle.toLowerCase())) || (info.author && c.name.toLowerCase() === info.author.toLowerCase()));
      const initial = { ...schema.blank(), id: info.id, title: info.title, creatorId: guess?.id || lists.creators[0]?.id || '', sourceUrl: getWatchUrl(info.id) };
      setAiStatus('Archive AI is reading available captions and preparing the summary…');
      try {
        const result = await analyzeArchiveVideo({
          videoId: info.id, title: info.title,
          arcs: lists.arcs.map(({ id, title, description }) => ({ id, title, description })),
          characters: lists.characters.map(({ id, name, description }) => ({ id, name, description })),
        });
        setAiDraft({ videoId: info.id, ...result });
        initial.arcIds = result.arcIds || [];
        initial.tags = result.tags || [];
        setAiStatus(`AI summary ready · ${result.confidence} confidence · review before saving`);
      } catch (aiError) {
        setAiStatus(`AI couldn't analyze this video: ${aiError.message}`);
      }
      setEditing({ isNew: true, rec: initial });
      if (!info.title) setMsg('Could not read the title from YouTube. Type it yourself.');
    } catch (e) { setMsg(e.message); setAiStatus(''); }
    finally { setFetching(false); }
  };

  const badges = (v) => (
    <>
      {(v.arcIds || []).slice(0, 2).map((a) => <span key={a} className="adm-chip">{arcName(a)}</span>)}
      {(v.arcIds || []).length > 2 && <span className="adm-chip">+{v.arcIds.length - 2}</span>}
      {!(v.arcIds || []).length && <span className="adm-chip warn">no category</span>}
      {v.manual && <span className="adm-chip gold">added by you</span>}
      {v.autoAdded && <span className="adm-chip green">auto</span>}
      {vc.edited[v.id] && <span className="adm-chip gold">edited</span>}
    </>
  );

  return (
    <>
      <Panel icon={Link2} title="Add a video from its link" sub={aiStatus || "Paste a YouTube link. Archive AI analyzes available captions and prepares a summary before you save."}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input style={{ ...field, flex: '1 1 260px', width: 'auto', padding: '11px 14px', borderRadius: 12 }} placeholder="https://www.youtube.com/watch?v=…" value={link} onChange={(e) => setLink(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && link.trim() && !fetching) fromLink(); }} />
          <Button variant="primary" icon={Plus} disabled={fetching || busy || !link.trim()} onClick={fromLink}>{fetching ? 'Looking…' : 'Get video'}</Button>
          <Button onClick={() => setEditing({ isNew: true, rec: schema.blank() })}>Add by hand</Button>
        </div>
      </Panel>

      <Panel
        icon={Film}
        title={`All videos · ${shown.length === lists.videos.length ? lists.videos.length : `${shown.length} of ${lists.videos.length}`}`}
        actions={(
          <>
            {vc.removed.length > 0 && <Button size="sm" icon={Undo2} onClick={() => setShowRemoved(true)}>Removed ({vc.removed.length})</Button>}
            <div className="adm-seg" role="group" aria-label="View">
              <button type="button" className={view === 'grid' ? 'on' : ''} onClick={() => setView('grid')}><LayoutGrid size={14} />Cards</button>
              <button type="button" className={view === 'list' ? 'on' : ''} onClick={() => setView('list')}><List size={14} />List</button>
            </div>
          </>
        )}
      >
        <div className="adm-search">
          <Search size={17} aria-hidden="true" />
          <input className="adm-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title, tag, description or id…" aria-label="Search videos" />
        </div>
        <div className="adm-filters">
          <select style={field} value={creator} onChange={(e) => setCreator(e.target.value)} aria-label="Creator">
            <option value="all">All creators</option>{lists.creators.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select style={field} value={arc} onChange={(e) => setArc(e.target.value)} aria-label="Category">
            <option value="all">All categories</option><option value="none">No category yet ({noCategory})</option>{lists.arcs.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
          </select>
          <select style={field} value={source} onChange={(e) => setSource(e.target.value)} aria-label="Source">
            <option value="all">Every source</option><option value="mine">Added by me</option><option value="edited">Edited by me</option><option value="auto">Added automatically</option>
          </select>
          <select style={field} value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
            <option value="new">Newest first</option><option value="old">Oldest first</option><option value="title">By title (A–Z)</option>
          </select>
        </div>
        <label className="adm-toggle" style={{ fontSize: 13.5 }}>
          <input type="checkbox" checked={allShownSelected} onChange={toggleAll} /><i aria-hidden="true" /><span>Select all shown ({page.length})</span>
        </label>
      </Panel>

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

      {view === 'grid' && page.length > 0 && (
        <div className="adm-grid">
          {page.map((v) => (
            <article key={v.id} className={`adm-vcard${sel.has(v.id) ? ' sel' : ''}`}>
              <div className="adm-thumb">
                <img src={thumb(v)} alt="" loading="lazy" />
                {v.duration && <span className="adm-dur">{v.duration}</span>}
                <button type="button" className={`adm-check${sel.has(v.id) ? ' on' : ''}`} aria-label={`Select ${v.title}`} aria-pressed={sel.has(v.id)} onClick={() => toggle(v.id)}>{sel.has(v.id) && <Check size={16} />}</button>
              </div>
              <div className="adm-vbody">
                <div className="adm-vtitle">{v.title}</div>
                <div className="adm-meta">{creatorName(v.creatorId)} · {v.uploadDate || 'no date'}</div>
                <div className="adm-chips">{badges(v)}</div>
                <div className="adm-actions">
                  <Button size="sm" icon={Pencil} disabled={busy} onClick={() => setEditing({ isNew: false, rec: v })}>Edit</Button>
                  <Button size="sm" icon={Trash2} disabled={busy} onClick={() => removeOne(v)}>Remove</Button>
                  <Button size="sm" icon={Bell} disabled={busy} onClick={() => notifyAll(v)}>Notify</Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      {view === 'list' && page.length > 0 && (
        <div className="adm-list">
          {page.map((v) => (
            <div key={v.id} className={`adm-item${sel.has(v.id) ? ' sel' : ''}`}>
              <input type="checkbox" aria-label={`Select ${v.title}`} checked={sel.has(v.id)} onChange={() => toggle(v.id)} />
              <img className="adm-vthumb" src={thumb(v)} alt="" loading="lazy" />
              <div className="t"><b>{v.title}</b><span>{creatorName(v.creatorId)} · {v.uploadDate || 'no date'}{v.duration ? ` · ${v.duration}` : ''}</span></div>
              <a className="btn btn-outline btn-sm" href={getWatchUrl(v.id)} target="_blank" rel="noreferrer noopener" aria-label="Open on YouTube"><ExternalLink size={15} /></a>
              <Button size="sm" icon={Pencil} disabled={busy} onClick={() => setEditing({ isNew: false, rec: v })}>Edit</Button>
              <Button size="sm" icon={Trash2} disabled={busy} onClick={() => removeOne(v)} aria-label="Remove" />
              <Button size="sm" icon={Bell} disabled={busy} onClick={() => notifyAll(v)} aria-label="Send notification" />
            </div>
          ))}
        </div>
      )}
      {!shown.length && <Panel><Empty icon={Film} title="No videos match">Change the search or the filters above.</Empty></Panel>}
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
          {!vc.removed.length && <Empty icon={Film} title="Nothing removed" />}
        </Modal>
      )}
    </>
  );
}
