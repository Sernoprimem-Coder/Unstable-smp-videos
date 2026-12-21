import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Bell, CalendarDays, Download, Film, FileText, History as HistoryIcon, Layers, LayoutDashboard, LogIn, LogOut, Map as MapIcon, MapPin, RotateCcw, Search, ShieldCheck, Upload, UserRound, Users, Youtube } from 'lucide-react';
import PageContainer from '../components/layout/PageContainer';
import Button from '../components/common/Button';
import useDocumentTitle from '../hooks/useDocumentTitle';
import AdminVideos from './AdminVideos';
import AdminCollection from './AdminCollection';
import AdminYouTube from './AdminYouTube';
import AdminBroadcast from './AdminBroadcast';
import AdminArcStyle from './AdminArcStyle';
import AdminHistory from './AdminHistory';
import { addHistory, applyOps } from '../services/adminHistory';
import { CSS, Empty, Panel, Toast } from './adminUi';
import { SCHEMAS, TAB_ORDER, labelOf } from './adminSchema';
import { changeSummary } from './adminOps';
import { BASE_DATA, applyCollection } from '../services/archiveService';
import { COLS, EMPTY, adminAvailable, getIdToken, loadOverrides, normalize, saveOverrides, signIn, signOutUser, watchUser } from '../services/adminService';

const today = () => new Date().toISOString().slice(0, 10);
const ICONS = { videos: Film, arcs: Layers, characters: Users, creators: UserRound, wiki: BookOpen, locations: MapPin, maps: MapIcon, summaries: FileText, updates: Bell, events: CalendarDays };

export default function AdminPage() {
  useDocumentTitle('Owner tools');
  const [user, setUser] = useState(undefined);        // undefined = checking, null = signed out
  const [ov, setOv] = useState(EMPTY);
  const [tab, setTab] = useState('overview');
  const [toast, setToast] = useState(null);           // { text, undo? }
  const [busy, setBusy] = useState(false);
  const [autoRun, setAutoRun] = useState(false);
  const [gq, setGq] = useState('');
  const [open, setOpen] = useState(null);             // { k, id }: open this record's editor

  useEffect(() => {
    let off = () => {};
    watchUser(setUser).then((u) => { off = u; }).catch(() => setUser(null));
    loadOverrides().then((o) => { if (o) setOv(o); });
    return () => off();
  }, []);
  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(null), toast.undo ? 10000 : 6000);
    return () => clearTimeout(id);
  }, [toast]);

  const setMsg = (text) => setToast(text ? { text } : null);
  const lists = useMemo(() => Object.fromEntries(COLS.map((k) => [k, applyCollection(BASE_DATA[k], ov.c[k])])), [ov]);
  const baseIds = useMemo(() => Object.fromEntries(COLS.map((k) => [k, new Set(BASE_DATA[k].map((r) => r.id))])), []);
  const changes = useMemo(() => changeSummary(ov), [ov]);
  const changed = (k) => changes.find((c) => c.name === k);

  // every save is added to the log (ov.history); the toast's Undo and the History tab both undo from it
  const persist = async (next, text, extra = {}) => {
    setBusy(true); setToast(null);
    try { await saveOverrides(next, await getIdToken()); setOv(next); setToast({ text, ...extra }); return true; }
    catch (e) { setToast({ text: e.message || 'Could not save.' }); return false; }
    finally { setBusy(false); }
  };
  const commit = async (next, ok, noUndo) => {
    const withLog = addHistory(ov, next, ok);
    const added = withLog.history.length > (ov.history || []).length;
    return persist(withLog, ok, { undo: !noUndo && added ? true : null, entryId: added ? withLog.history[withLog.history.length - 1].id : null });
  };
  const flip = async (id, dir) => {
    const e = (ov.history || []).find((h) => h.id === id); if (!e) return;
    const next = { ...applyOps(ov, e.ops, dir), history: ov.history.map((h) => (h.id === id ? { ...h, undone: dir === 'undo' } : h)) };
    await persist(next, dir === 'undo' ? 'Undone. It is back to how it was.' : 'Done again.', dir === 'undo' ? { redoId: id } : {});
  };
  const undoLast = () => { if (toast?.entryId) flip(toast.entryId, 'undo'); };
  const titleOf = (k, id) => { const r = lists[k]?.find((x) => x.id === id) || BASE_DATA[k]?.find((x) => x.id === id); return r ? labelOf(k, r) : id; };
  const singular = (k) => SCHEMAS[k]?.single || k;
  const resetVideos = async () => {
    if (window.confirm('Put ALL videos back to how they were before any of your edits? (You can undo this from the History tab.)')) await commit({ ...ov, c: { ...ov.c, videos: { added: [], removed: [], edited: {} } } }, 'All videos are back to the original.');
  };

  const hits = useMemo(() => {
    const n = gq.trim().toLowerCase();
    if (n.length < 2) return [];
    const out = [];
    for (const k of TAB_ORDER) {
      for (const r of lists[k]) {
        if (`${labelOf(k, r)} ${r.id}`.toLowerCase().includes(n)) { out.push({ k, r }); if (out.length >= 12) return out; }
      }
    }
    return out;
  }, [gq, lists]);

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify(ov, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `unstable-archive-changes-${today()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  const importBackup = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const next = normalize(JSON.parse(await file.text()));
      if (window.confirm('Replace all your current changes with the ones in this file?')) await commit(next, 'Backup restored.');
    } catch { setMsg('That file is not a valid backup.'); }
  };
  const resetAll = async () => {
    if (window.confirm('Undo EVERY change you made in the panel and go back to the built-in data? (You can undo this from the History tab.)')) await commit({ ...EMPTY, site: ov.site }, 'Everything is back to the original.');
  };
  const go = (k) => { setAutoRun(false); setTab(k); window.scrollTo?.({ top: 0 }); };

  if (!adminAvailable()) return <PageContainer title="Owner tools"><p className="muted">Firebase is not set up in AppConfig.js yet.</p></PageContainer>;

  const totalChanges = changes.reduce((n, c) => n + c.added + c.edited + c.removed, 0);
  const openFor = (k) => (open?.k === k ? open.id : null);

  return (
    <PageContainer title="Owner tools" description="Change anything in the app from here. Every change is saved at once and shows up for everyone right away.">
      <style>{CSS}</style>
      <div className="adm">
        <div className="adm-top">
          {user ? (
            <>
              <div className="adm-user">
                <div className="adm-avatar" aria-hidden="true">{(user.email || '?')[0].toUpperCase()}</div>
                <div style={{ minWidth: 0 }}><b>Owner</b><span><ShieldCheck size={13} aria-hidden="true" style={{ verticalAlign: '-2px' }} /> {user.email}</span></div>
              </div>
              <Button size="sm" icon={LogOut} onClick={() => signOutUser()}>Sign out</Button>
            </>
          ) : (
            <>
              <div className="adm-user"><div className="adm-avatar" aria-hidden="true"><ShieldCheck size={20} /></div><div><b>Owner sign-in</b><span>{user === undefined ? 'Checking…' : 'Only the owner’s Google account can change anything.'}</span></div></div>
              {user === null && <Button variant="primary" icon={LogIn} onClick={() => signIn().catch((e) => setMsg(e.message || 'Sign-in failed.'))}>Sign in with Google</Button>}
            </>
          )}
        </div>

        {user && (
          <div className="adm-layout">
            <nav className="adm-rail" aria-label="Owner tools sections">
              <button type="button" className={`adm-nav${tab === 'overview' ? ' on' : ''}`} onClick={() => go('overview')}><LayoutDashboard size={17} aria-hidden="true" />Overview</button>
              <button type="button" className={`adm-nav${tab === 'youtube' ? ' on' : ''}`} onClick={() => go('youtube')}><Youtube size={17} aria-hidden="true" />YouTube check</button>
              <button type="button" className={`adm-nav${tab === 'history' ? ' on' : ''}`} onClick={() => go('history')}><HistoryIcon size={17} aria-hidden="true" />History<span className="n">{(ov.history || []).length}</span></button>
              <button type="button" className={`adm-nav${tab === 'broadcast' ? ' on' : ''}`} onClick={() => go('broadcast')}><Bell size={17} aria-hidden="true" />Banner and notify</button>
              <div className="adm-sep" />
              {TAB_ORDER.map((k) => {
                const Icon = ICONS[k];
                return <button key={k} type="button" className={`adm-nav${tab === k ? ' on' : ''}`} onClick={() => go(k)}><Icon size={17} aria-hidden="true" />{SCHEMAS[k].label}<span className="n">{lists[k].length}</span></button>;
              })}
            </nav>

            <div className="adm-main">
              {tab === 'overview' && (
                <>
                  <Panel title="What is in the app now" sub="Press a box to open it.">
                    <div className="adm-stats">
                      {TAB_ORDER.map((k) => {
                        const Icon = ICONS[k]; const c = changed(k);
                        return (
                          <button key={k} type="button" className="adm-stat" onClick={() => go(k)}>
                            <span className="ic"><Icon size={18} aria-hidden="true" /></span>
                            <strong>{lists[k].length}</strong>
                            <small>{SCHEMAS[k].label}</small>
                            {c && <em>{[c.added && `+${c.added} new`, c.edited && `${c.edited} edited`, c.removed && `${c.removed} removed`].filter(Boolean).join(' · ')}</em>}
                          </button>
                        );
                      })}
                    </div>
                  </Panel>

                  <AdminArcStyle ov={ov} busy={busy} commit={commit} />

                  <Panel icon={Search} title="Find anything" sub="Search every video, category, character, wiki page and more. Press a result to edit it.">
                    <input className="adm-input" placeholder="Type at least 2 letters…" value={gq} onChange={(e) => setGq(e.target.value)} aria-label="Find anything" />
                    {hits.length > 0 && (
                      <div className="adm-picklist">
                        {hits.map(({ k, r }) => <button key={`${k}-${r.id}`} type="button" className="adm-hit" onClick={() => { setTab(k); setOpen({ k, id: r.id }); setGq(''); }}>{labelOf(k, r)}<small>{SCHEMAS[k].single}</small></button>)}
                      </div>
                    )}
                    {gq.trim().length >= 2 && !hits.length && <p className="adm-sub">Nothing found.</p>}
                  </Panel>

                  <Panel title="Quick actions">
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <Button variant="primary" icon={Youtube} onClick={() => { setAutoRun(true); setTab('youtube'); }}>Check YouTube now</Button>
                      <Button onClick={() => go('videos')}>Add a video</Button>
                      <Button onClick={() => go('arcs')}>Add a category</Button>
                      <Button onClick={() => go('characters')}>Add a character</Button>
                      <Button onClick={() => go('wiki')}>Add a wiki page</Button>
                    </div>
                  </Panel>

                  <Panel icon={HistoryIcon} title="Your changes" sub={totalChanges ? `${totalChanges} changes saved on top of the built-in data.` : undefined}>
                    {!changes.length && <Empty icon={HistoryIcon} title="No changes yet">Everything you add, edit or remove will be listed here.</Empty>}
                    {changes.map((r) => (
                      <div key={r.name} className="adm-row">
                        <span style={{ flex: 1, fontWeight: 600 }}>{SCHEMAS[r.name].label}</span>
                        <span className="adm-meta">{r.added} added · {r.edited} edited · {r.removed} removed</span>
                      </div>
                    ))}
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <Button icon={Download} onClick={exportBackup}>Download a backup</Button>
                      <label className="btn btn-outline" style={{ cursor: 'pointer' }}><Upload size={17} aria-hidden="true" />Restore a backup<input type="file" accept="application/json,.json" hidden onChange={importBackup} /></label>
                      <Button icon={RotateCcw} disabled={busy || !changes.length} onClick={resetAll}>Undo all changes</Button>
                      <Button icon={HistoryIcon} onClick={() => go('history')}>See every change</Button>
                    </div>
                  </Panel>
                </>
              )}
              {tab === 'history' && <AdminHistory ov={ov} busy={busy} titleOf={titleOf} singular={singular} onUndo={(id) => flip(id, 'undo')} onRedo={(id) => flip(id, 'redo')} onResetVideos={resetVideos} />}
              {tab === 'broadcast' && <AdminBroadcast lists={lists} setMsg={(text) => setToast(text ? { text } : null)} />}
              {tab === 'youtube' && <AdminYouTube key={String(autoRun)} ov={ov} lists={lists} baseIds={baseIds} commit={commit} busy={busy} setMsg={setMsg} autoRun={autoRun} />}
              {tab === 'videos' && <AdminVideos ov={ov} lists={lists} baseIds={baseIds} commit={commit} busy={busy} setMsg={setMsg} openId={openFor('videos')} onOpened={() => setOpen(null)} />}
              {tab !== 'overview' && tab !== 'videos' && tab !== 'youtube' && tab !== 'broadcast' && tab !== 'history' && <AdminCollection key={tab} name={tab} ov={ov} lists={lists} baseIds={baseIds} commit={commit} busy={busy} openId={openFor(tab)} onOpened={() => setOpen(null)} />}
            </div>
          </div>
        )}
      </div>
      <Toast toast={toast} onUndo={undoLast} />
    </PageContainer>
  );
}
