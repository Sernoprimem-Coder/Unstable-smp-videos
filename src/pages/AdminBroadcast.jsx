import { useState } from 'react';
import { Bell, Send, Trash2 } from 'lucide-react';
import Button from '../components/common/Button';
import { Panel, Toggle, field } from './adminUi';
import { getIdToken } from '../services/adminService';
import { saveAnnouncement } from '../services/announceService';

export default function AdminBroadcast({ lists, setMsg }) {
  const videos = [...lists.videos].sort((a, b) => String(b.uploadDate).localeCompare(String(a.uploadDate)));
  const [f, setF] = useState({ videoId: videos[0]?.id || '', creatorId: videos[0]?.creatorId || '', title: videos[0]?.title || '', message: '', days: 3, banner: true, push: false });
  const [find, setFind] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (p) => setF((o) => ({ ...o, ...p }));
  const creator = lists.creators.find((c) => c.id === f.creatorId);
  const pick = (id) => { const v = videos.find((x) => x.id === id); set({ videoId: id, title: v.title, creatorId: v.creatorId }); };
  const publish = async (off) => {
    if (!off && f.push && !window.confirm('Send this notification to every subscribed device?')) return;
    setBusy(true);
    try {
      await saveAnnouncement(off ? { id: String(Date.now()), banner: false, push: false } : { ...f, id: String(Date.now()), creator: creator?.name || f.creatorId, until: Date.now() + f.days * 864e5 }, await getIdToken());
      setMsg(off ? 'Banner removed.' : f.push ? 'Published. The notification goes out on the next run of “Send announcement”.' : 'Published.');
    } catch (e) { setMsg(e.message); } finally { setBusy(false); }
  };
  const input = { ...field, width: '100%', padding: '12px 14px', borderRadius: 12 };
  const shown = videos.filter((v) => v.id === f.videoId || v.title.toLowerCase().includes(find.toLowerCase())).slice(0, 60);
  return (
    <Panel icon={Bell} title="Banner and notification" sub="Show any video as any creator, with your own words.">
      <div className="adm-preview">
        <img src={`https://i.ytimg.com/vi/${f.videoId}/hqdefault.jpg`} alt="" />
        <div><small>{creator?.name}</small><b>{f.title}</b><span>{f.message}</span></div>
      </div>
      <label>Find a video<input style={input} value={find} onChange={(e) => setFind(e.target.value)} /></label>
      <label>Video<select style={input} value={f.videoId} onChange={(e) => pick(e.target.value)}>{shown.map((v) => <option key={v.id} value={v.id}>{v.title}</option>)}</select></label>
      <label>Show as<select style={input} value={f.creatorId} onChange={(e) => set({ creatorId: e.target.value })}>{lists.creators.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <label>Title<input style={input} maxLength={120} value={f.title} onChange={(e) => set({ title: e.target.value })} /></label>
      <label>Message (optional)<input style={input} maxLength={140} value={f.message} onChange={(e) => set({ message: e.target.value })} /></label>
      <label>Banner stays for<select style={input} value={f.days} onChange={(e) => set({ days: Number(e.target.value) })}>{[1, 3, 7, 14].map((d) => <option key={d} value={d}>{d} days</option>)}</select></label>
      {[['banner', 'Show the banner in the app'], ['push', 'Send a notification']].map(([k, label]) => <label key={k} className="adm-check"><input type="checkbox" checked={f[k]} onChange={(e) => set({ [k]: e.target.checked })} />{label}</label>)}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <Button variant="primary" icon={Send} disabled={busy || !f.videoId || (!f.banner && !f.push)} onClick={() => publish(false)}>Publish</Button>
        <Button icon={Trash2} disabled={busy} onClick={() => publish(true)}>Remove banner</Button>
      </div>
    </Panel>
  );
}
