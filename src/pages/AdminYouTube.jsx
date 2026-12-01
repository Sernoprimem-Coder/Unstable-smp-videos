import { useEffect, useMemo, useState } from 'react';
import { Plus, RefreshCw } from 'lucide-react';
import Button from '../components/common/Button';
import { field } from './adminUi';
import { SCHEMAS } from './adminSchema';
import { restoreRecord, saveRecord } from './adminOps';
import { channelsFrom, checkChannels, getKey, loadChannelPrefs, resolveChannel, saveChannelPrefs, setKey } from '../services/youtubeCheck';
import { getWatchUrl } from '../services/youtubeService';

export default function AdminYouTube({ ov, lists, baseIds, commit, busy, setMsg, autoRun }) {
  const [key, setKeyState] = useState(getKey());
  const [keyInput, setKeyInput] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [picked, setPicked] = useState(() => new Set());
  const [checkedAt, setCheckedAt] = useState('');
  const [prefs, setPrefsState] = useState(loadChannelPrefs);
  const [addInput, setAddInput] = useState('');
  const [addCreator, setAddCreator] = useState(lists.creators[0]?.id || '');
  const [adding, setAdding] = useState(false);
  const setPrefs = (p) => { setPrefsState(p); saveChannelPrefs(p); };
  const channels = useMemo(() => channelsFrom(lists.creators, prefs), [lists.creators, prefs]);
  const active = channels.filter((c) => !prefs.off.includes(c.id));

  const inApp = useMemo(() => new Set(lists.videos.map((v) => v.id)), [lists.videos]);
  const rows = (results || []).filter((r) => !inApp.has(r.id));
  const creatorName = (id) => lists.creators.find((c) => c.id === id)?.name || id;

  const run = async () => {
    setLoading(true); setMsg('');
    try {
      if (!active.length) { setMsg('Tick at least one channel to check.'); return; }
      const found = await checkChannels(active, key);
      setResults(found);
      setCheckedAt(new Date().toLocaleTimeString());
      setPicked(new Set(found.filter((r) => r.likely && !inApp.has(r.id)).map((r) => r.id)));
    } catch (e) { setMsg(e.message || 'Could not check YouTube.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { if (autoRun && key) run(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleChannel = (id) => setPrefs({ ...prefs, off: prefs.off.includes(id) ? prefs.off.filter((x) => x !== id) : [...prefs.off, id] });
  const addChannel = async () => {
    setAdding(true); setMsg('');
    try {
      const ch = await resolveChannel(addInput, key);
      if (channels.some((c) => c.channelId === ch.channelId || (c.handle && ch.handle && c.handle.toLowerCase() === ch.handle.toLowerCase()))) { setMsg('That channel is already in the list.'); return; }
      setPrefs({ ...prefs, extras: [...prefs.extras, { id: `x-${ch.channelId}`, name: ch.name, handle: ch.handle, channelId: ch.channelId, creatorId: addCreator }] });
      setAddInput(''); setMsg(`Added the channel ${ch.name}.`);
    } catch (e) { setMsg(e.message || 'Could not add that channel.'); }
    finally { setAdding(false); }
  };
  const removeChannel = (id) => setPrefs({ off: prefs.off.filter((x) => x !== id), extras: prefs.extras.filter((x) => x.id !== id) });
  const fileUnder = (id, creatorId) => setPrefs({ ...prefs, extras: prefs.extras.map((x) => (x.id === id ? { ...x, creatorId } : x)) });
  const toggle = (id) => setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const addPicked = async () => {
    const chosen = rows.filter((r) => picked.has(r.id));
    if (!chosen.length) return;
    let next = ov;
    chosen.forEach((r) => {
      if (ov.c.videos.removed.includes(r.id)) { next = restoreRecord(next, 'videos', r.id); return; }
      next = saveRecord(next, 'videos', {
        ...SCHEMAS.videos.blank(), id: r.id, title: r.title, creatorId: r.creatorId, uploadDate: r.uploadDate, duration: r.duration,
        description: r.description.slice(0, 600), sourceUrl: getWatchUrl(r.id),
      }, baseIds.videos);
    });
    if (await commit(next, `${chosen.length} video${chosen.length > 1 ? 's' : ''} added. They are live now.`)) setPicked(new Set());
  };

  if (!key) {
    return (
      <section className="card stack">
        <h3 className="card-title">Set up “Check YouTube now” (one time)</h3>
        <ol className="steps">
          <li>Open <a href="https://console.cloud.google.com/apis/library/youtube.googleapis.com" target="_blank" rel="noreferrer noopener">Google Cloud: YouTube Data API v3</a>, choose the project <strong>unstable-archi</strong> and press <strong>Enable</strong>.</li>
          <li>Open <strong>APIs &amp; Services → Credentials → Create credentials → API key</strong>.</li>
          <li>On that key press <strong>Edit</strong>. Under <strong>Application restrictions</strong> choose <strong>Websites</strong> and add <code>https://unstable-archive.netlify.app/*</code>. Under <strong>API restrictions</strong> choose <strong>YouTube Data API v3</strong>. Save.</li>
          <li>Paste the key here:</li>
        </ol>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <input style={{ ...field, flex: '1 1 260px', width: 'auto' }} placeholder="Paste the API key" value={keyInput} onChange={(e) => setKeyInput(e.target.value)} />
          <Button variant="primary" disabled={!keyInput.trim()} onClick={() => { setKey(keyInput); setKeyState(keyInput.trim()); setKeyInput(''); }}>Save key on this device</Button>
        </div>
        <p className="small muted">The key stays in this browser only. Because it is limited to your website and to YouTube, it is safe even if someone sees it.</p>
      </section>
    );
  }

  return (
    <div className="stack">
      <section className="card stack">
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <h3 className="card-title" style={{ margin: 0 }}>Newest videos on {active.length} channel{active.length === 1 ? '' : 's'}</h3>
          <Button variant="primary" icon={RefreshCw} disabled={loading} onClick={run}>{loading ? 'Checking…' : 'Check YouTube now'}</Button>
        </div>
        {results && <p className="small muted">Checked at {checkedAt}. {rows.length ? `${rows.length} not in the app yet.` : 'Everything new is already in the app.'}</p>}
        {!results && !loading && <p className="small muted">Press the button to see which new videos are not in the app yet. Videos that mention Unstable SMP are ticked for you.</p>}
        <p className="small"><button type="button" className="adm-chip x" onClick={() => { setKey(''); setKeyState(''); setResults(null); }}>Change API key</button></p>
      </section>

      <section className="card stack">
        <h3 className="card-title" style={{ margin: 0 }}>Channels to check</h3>
        <p className="small muted">Tick the channels you want. Add any other YouTube channel with its link or @handle.</p>
        {channels.map((c) => (
          <div key={c.id} className="adm-row" style={{ paddingTop: 8 }}>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', flex: '1 1 200px' }}>
              <input type="checkbox" checked={!prefs.off.includes(c.id)} onChange={() => toggleChannel(c.id)} />
              <span><strong>{c.name}</strong> <span className="small muted">{c.handle}</span></span>
            </label>
            {c.extra && (
              <>
                <select style={{ ...field, width: 'auto' }} value={c.creatorId} onChange={(e) => fileUnder(c.id, e.target.value)} aria-label={`Creator for ${c.name}`}>
                  {lists.creators.map((cr) => <option key={cr.id} value={cr.id}>File under {cr.name}</option>)}
                </select>
                <Button size="sm" onClick={() => removeChannel(c.id)}>Remove</Button>
              </>
            )}
          </div>
        ))}
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <input style={{ ...field, flex: '1 1 220px', width: 'auto' }} placeholder="@handle or channel link" value={addInput} onChange={(e) => setAddInput(e.target.value)} />
          <select style={{ ...field, width: 'auto' }} value={addCreator} onChange={(e) => setAddCreator(e.target.value)} aria-label="Creator to file its videos under">
            {lists.creators.map((cr) => <option key={cr.id} value={cr.id}>File under {cr.name}</option>)}
          </select>
          <Button icon={Plus} disabled={adding || !addInput.trim()} onClick={addChannel}>{adding ? 'Looking…' : 'Add channel'}</Button>
        </div>
      </section>

      {rows.length > 0 && (
        <section className="card stack">
          <div className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <Button variant="primary" icon={Plus} disabled={busy || !picked.size} onClick={addPicked}>Add {picked.size || ''} selected to the app</Button>
            <Button size="sm" onClick={() => setPicked(new Set(rows.map((r) => r.id)))}>Select all</Button>
            <Button size="sm" onClick={() => setPicked(new Set())}>Select none</Button>
          </div>
          {rows.map((r) => (
            <div key={r.id} className="adm-row">
              <input type="checkbox" aria-label={`Select ${r.title}`} checked={picked.has(r.id)} onChange={() => toggle(r.id)} />
              <img src={`https://i.ytimg.com/vi/${r.id}/mqdefault.jpg`} alt="" width="112" height="63" loading="lazy" style={{ borderRadius: 6, objectFit: 'cover' }} />
              <div style={{ flex: '1 1 220px', minWidth: 0 }}>
                <div style={{ fontWeight: 600 }}>{r.title}</div>
                <div className="small muted">{creatorName(r.creatorId)}{r.channelName && r.channelName !== creatorName(r.creatorId) ? ` (${r.channelName})` : ''} · {r.uploadDate}{r.duration ? ` · ${r.duration}` : ''} · <a href={getWatchUrl(r.id)} target="_blank" rel="noreferrer noopener">open on YouTube</a></div>
                <span className={`adm-chip${r.likely ? ' x' : ''}`}>{r.likely ? 'mentions Unstable SMP' : 'not sure it is Unstable'}</span>
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
