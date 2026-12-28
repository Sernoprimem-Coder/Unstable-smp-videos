import { Link } from 'react-router-dom';
import useArchive from '../../hooks/useArchive';
import useT from '../../hooks/useT';
import useSettings from '../../hooks/useSettings';
import { getVideoSummary } from '../../services/videoService';
import { ROUTES } from '../../config/routes';
import T from '../common/T';
import wikiEvents from '../../data/wikiEvents.json';
import wikiN from '../../data/wikiEpisodes.json';
import { seekVideo, timeToSeconds } from '../../utils/timestamps';

export default function VideoSummary({ video }) {
  const archive = useArchive();
  const t = useT();
  const { language } = useSettings();
  const summary = getVideoSummary(archive, video);
  if (!summary) return <p className="muted"><T>No summary has been written for this video yet.</T></p>;
  const characters = (summary.characterIds || []).map((id) => archive.index.characters[id]).filter(Boolean);
  const locations = (summary.locationIds || []).map((id) => archive.index.locations[id]).filter(Boolean);
  const desc = (video.description || '').trim();
  const happened = wikiEvents.filter((e) => e.eps.includes(wikiN[video.id])); // the wiki's events for exactly this episode
  const moments = (summary.moments || []).filter((m) => timeToSeconds(m.t) != null);
  const jump = (time) => { seekVideo(video.id, timeToSeconds(time)); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  return (
    <div className="stack">
      <div className="section-head"><h2><T>Summary</T></h2></div>
      <p className="prose">{language === 'ar' && summary.summaryAr ? summary.summaryAr : summary.summary}</p>
      {moments.length > 0 && (<><h3><T>Moments (tap a time to watch it)</T></h3><ul className="list-plain">
        {moments.map((m) => <li key={m.t + m.text}><button type="button" className="link" onClick={() => jump(m.t)}>▶ {m.t}</button> {m.text}</li>)}
      </ul></>)}
      {happened.length > 0 && (<><h3><T>What happens in this episode</T></h3><ul className="list-plain">
        {happened.map((e) => <li key={e.num} style={{ marginBottom: 12 }}><strong>{e.name}</strong><p className="prose" style={{ margin: '4px 0 0' }}>{e.desc || e.short}</p></li>)}
      </ul><p className="summary-note">{t('Events from the Unstable Universe Wiki (CC BY-SA 3.0).')}</p></>)}
      {summary.source === 'unstable-universe-wiki' && <p className="summary-note">{t('Summary from the')} <a className="link" href="https://unstable-universe-mc.fandom.com/wiki/Unstable_Universe_Wiki" target="_blank" rel="noreferrer noopener">Unstable Universe Wiki</a> (CC BY-SA 3.0)</p>}
      {summary.ai && <p className="summary-note">{t('Written by AI from the wiki and the video description. It can contain mistakes.')} {(summary.aiSources || []).map((s) => <a key={s.url} className="link" href={s.url} target="_blank" rel="noreferrer">{s.label} </a>)}</p>}
      {summary.auto && <p className="summary-note">{t('Auto-written from the video title and archive data, not from watching the episode.')}</p>}
      {desc && <><h3>{t('From the video description')}</h3><p className="prose desc-text">{desc.length > 900 ? `${desc.slice(0, 900)}…` : desc}</p></>}
      {!happened.length && (language === 'ar' && summary.importantEventsAr?.length ? summary.importantEventsAr : summary.importantEvents || []).length > 0 && (<><h3><T>Important events</T></h3><ul className="list-plain">{(language === 'ar' && summary.importantEventsAr?.length ? summary.importantEventsAr : summary.importantEvents).map((e, i) => <li key={i}>{e}</li>)}</ul></>)}
      {characters.length > 0 && (<><h3><T>Characters</T></h3><div className="tag-list">{characters.map((c) => <Link key={c.id} className="badge badge-gold" to={ROUTES.character(c.id)}>{c.name}</Link>)}</div></>)}
      {locations.length > 0 && (<><h3><T>Locations</T></h3><div className="tag-list">{locations.map((l) => <Link key={l.id} className="badge" to={l.mapId ? ROUTES.map(l.mapId) : ROUTES.maps}>{l.name}</Link>)}</div></>)}
    </div>
  );
}
