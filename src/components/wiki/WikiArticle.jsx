import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Badge from '../common/Badge';
import Skeleton from '../common/Skeleton';
import WikiTitle from './WikiTitle';
import useArchive from '../../hooks/useArchive';
import { fetchWikiSummary } from '../../services/wikiService';
import { APP_CONFIG } from '../../app/AppConfig';
import { formatDate } from '../../utils/formatDate';
import { ROUTES } from '../../config/routes';
import T from '../common/T';

export default function WikiArticle({ article }) {
  const archive = useArchive();
  const live = !!(APP_CONFIG.wiki.apiUrl && article.pageTitle);
  const [remote, setRemote] = useState(article.cache || null);
  const [loading, setLoading] = useState(live);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!live) return undefined;
    let cancelled = false;
    setLoading(true); setError('');
    fetchWikiSummary(article).then((r) => { if (!cancelled) setRemote(r); }).catch((e) => { if (!cancelled) setError(e.message); }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [article, live]);

  const characters = (article.characterIds || []).map((id) => archive.index.characters[id]).filter(Boolean);
  const arcs = (article.arcIds || []).map((id) => archive.index.arcs[id]).filter(Boolean);
  const videos = (article.videoIds || []).map((id) => archive.index.videos[id]).filter(Boolean);
  const paragraphs = (article.body || '').split(/\n{2,}/).filter(Boolean);
  return (
    <article className="stack">
      <div className="row">{article.category && <Badge variant="gold">{article.category}</Badge>}<Badge>{article.official ? 'Creator-confirmed' : 'Community wiki information'}</Badge></div>
      <WikiTitle article={article} as="h1" size={52} />
      {article.summary && <p className="prose">{article.summary}</p>}
      {paragraphs.length > 0 && <div className="prose">{paragraphs.map((p, i) => <p key={i}>{p}</p>)}</div>}
      {loading && <Skeleton height={80} />}
      {error && <p className="muted small">Live wiki lookup failed: {error}. Showing saved data.</p>}
      {remote?.extract && <div className="card stack"><h3><T>From the wiki</T></h3><p className="prose">{remote.extract}</p>{remote.lastUpdated && <span className="muted small">Wiki last edited {formatDate(remote.lastUpdated)}</span>}</div>}
      {characters.length > 0 && <><h3><T>Characters</T></h3><div className="tag-list">{characters.map((c) => <Link key={c.id} to={ROUTES.character(c.id)} className="badge badge-gold">{c.name}</Link>)}</div></>}
      {arcs.length > 0 && <><h3><T>Story arcs</T></h3><div className="tag-list">{arcs.map((a) => <Link key={a.id} to={ROUTES.arc(a.id)} className="badge badge-gold">{a.title}</Link>)}</div></>}
      {videos.length > 0 && <><h3><T>Related videos</T></h3><ul className="list-plain">{videos.map((v) => <li key={v.id}><Link className="link" to={ROUTES.video(v.id)}>{v.title}</Link></li>)}</ul></>}
    </article>
  );
}
