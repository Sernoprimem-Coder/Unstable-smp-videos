import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play } from 'lucide-react';
import useArchive from '../../hooks/useArchive';
import useT from '../../hooks/useT';
import Thumbnail from '../common/Thumbnail';
import CreatorAvatar from '../creators/CreatorAvatar';
import { ROUTES } from '../../config/routes';
import '../../styles/launch.css';

// What this device has already been shown: the welcome card once, and every video's animation once.
const KEY = 'ua:seen:v1';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
const remember = (ids) => { try { localStorage.setItem(KEY, JSON.stringify([...new Set([...(load() || []), ...ids])])); return true; } catch { return false; } };

export default function LaunchShow() {
  const archive = useArchive();
  const { videos, creators, index } = archive;
  const t = useT();
  const go = useNavigate();
  const [show, setShow] = useState(null); // { intro: true } | { list, i }

  useEffect(() => {
    if (show || !videos.length) return undefined;
    // wait a moment so the live data (newest uploads) has arrived
    const timer = setTimeout(() => {
      const seen = load();
      if (!seen) { if (remember(videos.map((v) => v.id))) setShow({ intro: true }); return; }
      const set = new Set(seen);
      const fresh = videos.filter((v) => !set.has(v.id)).sort((a, b) => String(a.uploadDate).localeCompare(String(b.uploadDate)));
      if (!fresh.length) return;
      // marked as seen the moment it appears, so it can never play twice
      if (remember(fresh.map((v) => v.id))) setShow({ list: fresh.slice(-5), i: 0 });
    }, 1800);
    return () => clearTimeout(timer);
  }, [videos, show === null]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!show) return undefined;
    const key = (e) => { if (e.key === 'Escape') setShow(null); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [show]);

  if (!show) return null;
  const v = show.intro ? null : show.list[show.i];
  const creator = v && index.creators[v.creatorId];
  const arc = v && index.arcs[(v.arcIds || [])[0]];
  const more = v && show.i < show.list.length - 1;
  return (
    <div className="ls" role="dialog" aria-modal="true" aria-label={v ? v.title : 'Unstable SMP'}>
      <div className="ls-rays" aria-hidden="true" />
      <div className="ls-bits" aria-hidden="true">{Array.from({ length: 18 }, (_, i) => <i key={i} style={{ '--x': `${(i * 37) % 100}%`, '--d': `${(i % 7) * 0.35}s`, '--s': `${6 + (i % 4) * 4}px` }} />)}</div>
      {show.intro ? (
        <div className="ls-card intro">
          <img className="ls-logo" src={`${import.meta.env.BASE_URL}icons/icon-512.png`} alt="" />
          <h2>Unstable SMP</h2>
          <p>{t('One world, countless stories.')}</p>
          <div className="ls-crew">{creators.map((c, i) => <span key={c.id} style={{ '--i': i }}><CreatorAvatar creator={c} size={52} /><b>{c.name}</b></span>)}</div>
          <button type="button" className="ls-go" onClick={() => setShow(null)} autoFocus><Play size={18} />{t('Enter the archive')}</button>
        </div>
      ) : (
        <div className="ls-card" key={v.id}>
          <span className="ls-tag">{t('NEW VIDEO')}{show.list.length > 1 ? ` ${show.i + 1}/${show.list.length}` : ''}</span>
          <div className="ls-pic"><Thumbnail video={v} alt={v.title} loading="eager" /></div>
          <h2>{v.title}</h2>
          <div className="ls-meta">{creator && <><CreatorAvatar creator={creator} size={34} /><b>{creator.name}</b></>}{arc && <em>{arc.title}</em>}</div>
          <div className="ls-acts">
            <button type="button" className="ls-go" onClick={() => { setShow(null); go(ROUTES.video(v.id)); }} autoFocus><Play size={18} />{t('Watch now')}</button>
            <button type="button" className="ls-skip" onClick={() => setShow(more ? { ...show, i: show.i + 1 } : null)}>{more ? t('Next') : t('Close')}</button>
          </div>
        </div>
      )}
    </div>
  );
}
