import { useEffect, useMemo, useState } from 'react';
import { Download, LogIn, LogOut, RotateCcw, ShieldCheck, Upload } from 'lucide-react';
import PageContainer from '../components/layout/PageContainer';
import Button from '../components/common/Button';
import useDocumentTitle from '../hooks/useDocumentTitle';
import AdminVideos from './AdminVideos';
import AdminCollection from './AdminCollection';
import AdminYouTube from './AdminYouTube';
import { CSS } from './adminUi';
import { SCHEMAS, TAB_ORDER } from './adminSchema';
import { changeSummary } from './adminOps';
import { BASE_DATA, applyCollection } from '../services/archiveService';
import { COLS, EMPTY, adminAvailable, getIdToken, loadOverrides, normalize, saveOverrides, signIn, signOutUser, watchUser } from '../services/adminService';

const today = () => new Date().toISOString().slice(0, 10);

export default function AdminPage() {
  useDocumentTitle('Owner tools');
  const [user, setUser] = useState(undefined);        // undefined = checking, null = signed out
  const [ov, setOv] = useState(EMPTY);
  const [tab, setTab] = useState('overview');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [autoRun, setAutoRun] = useState(false);

  useEffect(() => {
    let off = () => {};
    watchUser(setUser).then((u) => { off = u; }).catch(() => setUser(null));
    loadOverrides().then((o) => { if (o) setOv(o); });
    return () => off();
  }, []);
  useEffect(() => {
    if (!msg) return undefined;
    const id = setTimeout(() => setMsg(''), 6000);
    return () => clearTimeout(id);
  }, [msg]);

  const lists = useMemo(() => Object.fromEntries(COLS.map((k) => [k, applyCollection(BASE_DATA[k], ov.c[k])])), [ov]);
  const baseIds = useMemo(() => Object.fromEntries(COLS.map((k) => [k, new Set(BASE_DATA[k].map((r) => r.id))])), []);
  const changes = useMemo(() => changeSummary(ov), [ov]);

  const commit = async (next, ok) => {
    setBusy(true); setMsg('');
    try { await saveOverrides(next, await getIdToken()); setOv(next); setMsg(ok); return true; }
    catch (e) { setMsg(e.message || 'Could not save.'); return false; }
    finally { setBusy(false); }
  };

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
    if (window.confirm('Undo EVERY change you made in the panel and go back to the built-in data?')) await commit(EMPTY, 'Everything is back to the original.');
  };

  if (!adminAvailable()) return <PageContainer title="Owner tools"><p className="muted">Firebase is not set up in AppConfig.js yet.</p></PageContainer>;

  return (
    <PageContainer title="Owner tools" description="Change anything in the app from here. Every change is saved at once and shows up for everyone right away.">
      <style>{CSS}</style>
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
      </section>

      {user && (
        <>
          <nav className="adm-tabs" aria-label="Owner tools sections">
            <button type="button" className={`adm-tab${tab === 'overview' ? ' on' : ''}`} onClick={() => setTab('overview')}>Overview</button>
            <button type="button" className={`adm-tab${tab === 'youtube' ? ' on' : ''}`} onClick={() => { setAutoRun(false); setTab('youtube'); }}>YouTube check</button>
            {TAB_ORDER.map((k) => (
              <button key={k} type="button" className={`adm-tab${tab === k ? ' on' : ''}`} onClick={() => setTab(k)}>{SCHEMAS[k].label}<b>{lists[k].length}</b></button>
            ))}
          </nav>

          {tab === 'overview' && (
            <div className="stack">
              <section className="card stack">
                <h3 className="card-title">What is in the app now</h3>
                <div className="adm-stats">
                  {TAB_ORDER.map((k) => (
                    <button key={k} type="button" className="adm-stat" onClick={() => setTab(k)}><strong>{lists[k].length}</strong>{SCHEMAS[k].label}</button>
                  ))}
                </div>
                <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                  <Button variant="primary" onClick={() => { setAutoRun(true); setTab('youtube'); }}>Check YouTube now</Button>
                  <Button onClick={() => setTab('videos')}>Add a video</Button>
                  <Button onClick={() => setTab('arcs')}>Add a category</Button>
                  <Button onClick={() => setTab('characters')}>Add a character</Button>
                </div>
              </section>
              <section className="card stack">
                <h3 className="card-title">Your changes</h3>
                {!changes.length && <p className="muted small">You have not changed anything yet.</p>}
                {changes.map((r) => (
                  <div key={r.name} className="small">{SCHEMAS[r.name].label}: {r.added} added, {r.edited} edited, {r.removed} removed</div>
                ))}
                <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                  <Button icon={Download} onClick={exportBackup}>Download a backup</Button>
                  <label className="btn btn-outline" style={{ cursor: 'pointer' }}><Upload size={17} aria-hidden="true" />Restore a backup<input type="file" accept="application/json,.json" hidden onChange={importBackup} /></label>
                  <Button icon={RotateCcw} disabled={busy || !changes.length} onClick={resetAll}>Undo all changes</Button>
                </div>
              </section>
            </div>
          )}
          {tab === 'youtube' && <AdminYouTube key={String(autoRun)} ov={ov} lists={lists} baseIds={baseIds} commit={commit} busy={busy} setMsg={setMsg} autoRun={autoRun} />}
          {tab === 'videos' && <AdminVideos ov={ov} lists={lists} baseIds={baseIds} commit={commit} busy={busy} setMsg={setMsg} />}
          {tab !== 'overview' && tab !== 'videos' && tab !== 'youtube' && <AdminCollection key={tab} name={tab} ov={ov} lists={lists} baseIds={baseIds} commit={commit} busy={busy} />}
        </>
      )}
      {msg && <div className="adm-toast" role="status">{msg}</div>}
    </PageContainer>
  );
}
