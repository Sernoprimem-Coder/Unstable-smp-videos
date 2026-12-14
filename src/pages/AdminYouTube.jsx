import { useEffect, useMemo, useState } from 'react';
import { ExternalLink, KeyRound, Plus, RefreshCw, Radio, Youtube } from 'lucide-react';
import Button from '../components/common/Button';
import { Empty, Panel, Toggle, field } from './adminUi';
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
  const [fl, setFl] = useState({ q: '', creator: '', days: 0, len: 0, likely: false, oldest: false });
  const rows = (results || []).filter((r) => !inApp.has(r.id)
    && r.title.toLowerCase().includes(fl.q.toLowerCase())
    && (!fl.creator || r.creatorId === fl.creator)
    && (!fl.days || Date.now() - Date.parse(r.uploadDate) <= fl.days * 864e5)
    && (!fl.len || r.seconds >= fl.len)
    && (!fl.likely || r.likely));
  if (fl.oldest) rows.reverse();
  const filterBar = (
    <div className="adm-filters">
      <input style={field} placeholder="Search titles" value={fl.q} onChange={(e) => setFl({ ...fl, q: e.target.value })} />
      <select style={field} value={fl.creator} onChange={(e) => setFl({ ...fl, creator: e.target.value })}><option value="">All creators</option>{lists.creators.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
      <select style={field} value={fl.days} onChange={(e) => setFl({ ...fl, days: Number(e.target.value) })}><option value={0}>Any date</option><option value={1}>Last 24 hours</option><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option></select>
      <select style={field} value={fl.len} onChange={(e) => setFl({ ...fl, len: Number(e.target.value) })}><option value={0}>Any length</option><option value={181}>No Shorts</option><option value={1200}>20 minutes or more</option></select>
      <label><input type="checkbox" checked={fl.likely} onChange={(e) => setFl({ ...fl, likely: e.target.checked })} /> Likely Unstable only</label>
      <label><input type="checkbox" checked={fl.oldest} onChange={(e) => setFl({ ...fl, oldest: e.target.checked })} /> Oldest first</label>
    </div>
  );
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
      <Panel icon={KeyRound} title="Set up “Check YouTube now” (one time)" sub="Needs a free YouTube API key. It takes about two minutes.">
        <div className="adm-ytsetup">
          <ol>
            <li>Open <a href="https://console.cloud.google.com/apis/library/youtube.googleapis.com" target="_blank" rel="noreferrer noopener">Google Cloud: YouTube Data API v3</a>, choose the project <strong>unstable-archi</strong> and press <strong>Enable</strong>.</li>
            <li>Open <strong>APIs &amp; Services → Credentials → Create credentials → API key</strong>.</li>
            <li>On that key press <strong>Edit</strong>. Under <strong>Application restrictions</strong> choose <strong>Websites</strong> and add <code>https://unstable-archive.netlify.app/*</code>. Under <strong>API restrictions</strong> choose <strong>YouTube Data API v3</strong>. Save.</li>
            <li>Paste the key here:</li>
          </ol>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input style={{ ...field, flex: '1 1 260px', width: 'auto', padding: '11px 14px', borderRadius: 12 }} placeholder="Paste the API key" value={keyInput} onChange={(e) => setKeyInput(e.target.value)} />
          <Button variant="primary" disabled={!keyInput.trim()} onClick={() => { setKey(keyInput); setKeyState(keyInput.trim()); setKeyInput(''); }}>Save key on this device</Button>
        </div>
        <p className="adm-sub">The key stays in this browser only. Because it is limited to your website and to YouTube, it is safe even if someone sees it.</p>
      </Panel>
    );
  }

  return (
    <>
      <Panel
        icon={Youtube}
        title={`Newest videos on ${active.length} channel${active.length === 1 ? '' : 's'}`}
        sub={results ? `Checked at ${checkedAt}. ${rows.length ? `${rows.length} not in the app yet.` : 'Everything new is already in the app.'}` : 'Press the button to see which new videos are not in the app yet. Videos that mention Unstable SMP are ticked for you.'}
        actions={(
          <>
            <Button size="sm" onClick={() => { setKey(''); setKeyState(''); setResults(null); }}>Change API key</Button>
            <Button variant="primary" icon={RefreshCw} disabled={loading} onClick={run}>{loading ? 'Checking…' : 'Check YouTube now'}</Button>
          </>
        )}
      >
        {loading && <div style={{ display: 'grid', gap: 10 }}><div className="adm-skel" style={{ width: '60%' }} /><div className="adm-skel" style={{ width: '85%' }} /><div className="adm-skel" style={{ width: '45%' }} /></div>}
      </Panel>

      <Panel icon={Radio} title="Channels to check" sub="Switch on the channels you want. Add any other YouTube channel with its link or @handle.">
        <div className="adm-list">
          {channels.map((c) => (
            <div key={c.id} className="adm-item">
              <Toggle checked={!prefs.off.includes(c.id)} onChange={() => toggleChannel(c.id)} label="" />
              <div className="t"><b>{c.name}</b><span>{c.handle || (c.extra ? 'added by you' : '')}</span></div>
              {c.extra && (
                <>
                  <select style={{ ...field, width: 'auto', maxWidth: 200 }} value={c.creatorId} onChange={(e) => fileUnder(c.id, e.target.value)} aria-label={`Creator for ${c.name}`}>
                    {lists.creators.map((cr) => <option key={cr.id} value={cr.id}>File under {cr.name}</option>)}
                  </select>
                  <Button size="sm" onClick={() => removeChannel(c.id)}>Remove</Button>
                </>
              )}
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input style={{ ...field, flex: '1 1 220px', width: 'auto', padding: '11px 14px', borderRadius: 12 }} placeholder="@handle or channel link" value={addInput} onChange={(e) => setAddInput(e.target.value)} />
          <select style={{ ...field, width: 'auto' }} value={addCreator} onChange={(e) => setAddCreator(e.target.value)} aria-label="Creator to file its videos under">
            {lists.creators.map((cr) => <option key={cr.id} value={cr.id}>File under {cr.name}</option>)}
          </select>
          <Button icon={Plus} disabled={adding || !addInput.trim()} onClick={addChannel}>{adding ? 'Looking…' : 'Add channel'}</Button>
        </div>
      </Panel>

      {results && filterBar}
      {results && !rows.length && <Panel><Empty icon={Youtube} title="Nothing to show">No new videos match. Clear the filters to see everything.</Empty></Panel>}
      {rows.length > 0 && (
        <Panel
          title={`New videos · ${rows.length}`}
          actions={(
            <>
              <Button size="sm" onClick={() => setPicked(new Set(rows.map((r) => r.id)))}>Select all</Button>
              <Button size="sm" onClick={() => setPicked(new Set())}>Select none</Button>
              <Button variant="primary" icon={Plus} disabled={busy || !picked.size} onClick={addPicked}>Add {picked.size || ''} selected</Button>
            </>
          )}
        >
          <div className="adm-list">
            {rows.map((r) => (
              <div key={r.id} className={`adm-item${picked.has(r.id) ? ' sel' : ''}`}>
                <input type="checkbox" aria-label={`Select ${r.title}`} checked={picked.has(r.id)} onChange={() => toggle(r.id)} />
                <img className="adm-vthumb" src={`https://i.ytimg.com/vi/${r.id}/mqdefault.jpg`} alt="" loading="lazy" />
                <div className="t" style={{ whiteSpace: 'normal' }}>
                  <b style={{ whiteSpace: 'normal' }}>{r.title}</b>
                  <span style={{ whiteSpace: 'normal' }}>{creatorName(r.creatorId)}{r.channelName && r.channelName !== creatorName(r.creatorId) ? ` (${r.channelName})` : ''} · {r.uploadDate}{r.duration ? ` · ${r.duration}` : ''}</span>
                  <span className={`adm-chip${r.likely ? ' green' : ' warn'}`} style={{ marginTop: 6 }}>{r.likely ? 'mentions Unstable SMP' : 'not sure it is Unstable'}</span>
                </div>
                <a className="btn btn-outline btn-sm" href={getWatchUrl(r.id)} target="_blank" rel="noreferrer noopener" aria-label="Open on YouTube"><ExternalLink size={15} /></a>
              </div>
            ))}
          </div>
        </Panel>
      )}
    </>
  );
}
