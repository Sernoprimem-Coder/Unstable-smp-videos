import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import PageContainer from '../components/layout/PageContainer';
import Dropdown from '../components/common/Dropdown';
import SearchInput from '../components/common/SearchInput';
import EmptyState from '../components/common/EmptyState';
import Thumbnail from '../components/common/Thumbnail';
import Badge from '../components/common/Badge';
import CreatorBadge from '../components/creators/CreatorBadge';
import Button from '../components/common/Button';
import useT from '../hooks/useT';
import useArchive from '../hooks/useArchive';
import useWatchHistory from '../hooks/useWatchHistory';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { creatorName } from '../services/archiveService';
import { matchesQuery } from '../utils/normalizeSearch';
import { formatDate } from '../utils/formatDate';
import { ROUTES } from '../config/routes';
import T from '../components/common/T';

const PAGE = 30;

function Entry({ v, showArc }) {
  const archive = useArchive();
  const { isWatched } = useWatchHistory();
  const arcs = (v.arcIds || []).map((id) => archive.index.arcs[id]).filter(Boolean);
  return (
    <li className="timeline-event">
      <div className="tl-row">
      <Link to={ROUTES.video(v.id)} className="thumb tl-thumb" aria-label={v.title}><Thumbnail video={v} /></Link>
      <div className="tl-body">
      <div className="muted small">{formatDate(v.uploadDate)}</div>
      <Link to={ROUTES.video(v.id)} className={`link spoiler-item${isWatched(v.id) ? ' is-watched' : ''}`}>{v.title}</Link>
      <div className="tag-list">
        <CreatorBadge creatorId={v.creatorId} variant="gold" />
        {showArc && arcs.map((a) => <Link key={a.id} to={ROUTES.arc(a.id)} className="badge">{a.title}</Link>)}
        {isWatched(v.id) && <Badge variant="success"><T>Watched</T></Badge>}
      </div>
      </div>
      </div>
    </li>
  );
}

export default function TimelinePage() {
  const t = useT();
  const archive = useArchive();
  const { creators, arcs, videos } = archive;
  const [view, setView] = useState('date'); // date | story
  const [q, setQ] = useState('');
  const [creator, setCreator] = useState('all');
  const [arc, setArc] = useState('all');
  const [order, setOrder] = useState('asc');
  const [limit, setLimit] = useState(PAGE);
  useDocumentTitle('Timeline');

  const filtered = useMemo(() => videos.filter((v) =>
    (creator === 'all' || v.creatorId === creator) &&
    (arc === 'all' || (v.arcIds || []).includes(arc)) &&
    (!q.trim() || matchesQuery([v.title, creatorName(archive, v.creatorId)], q))), [videos, creator, arc, q, archive]);

  const sorted = useMemo(() => [...filtered].sort((a, b) => (order === 'asc' ? 1 : -1) * String(a.uploadDate).localeCompare(String(b.uploadDate))), [filtered, order]);

  const groups = useMemo(() => {
    if (view !== 'story') return [];
    const orderedArcs = [...arcs].sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)));
    if (order === 'desc') orderedArcs.reverse();
    const out = orderedArcs.map((a) => ({ arc: a, items: sorted.filter((v) => (v.arcIds || []).includes(a.id)) })).filter((g) => g.items.length);
    const loose = sorted.filter((v) => !(v.arcIds || []).length);
    if (loose.length) out.push({ arc: { id: 'none', title: 'No storyline yet' }, items: loose });
    return out;
  }, [view, arcs, sorted, order]);

  const reset = (fn) => (v) => { fn(v); setLimit(PAGE); };
  return (
    <PageContainer title="Timeline" description="Follow the archive by upload date, or group it by storyline. This is upload order, not a claim about exact in-world chronology.">
      <div className="filters">
        <div className="row" role="tablist" aria-label="Timeline view">
          <button type="button" role="tab" aria-selected={view === 'date'} className={`chip${view === 'date' ? ' is-active' : ''}`} onClick={() => setView('date')}>{t('By upload date')}</button>
          <button type="button" role="tab" aria-selected={view === 'story'} className={`chip${view === 'story' ? ' is-active' : ''}`} onClick={() => setView('story')}>{t('By storyline')}</button>
        </div>
        <SearchInput value={q} onChange={reset(setQ)} placeholder="Find an episode" label="Find an episode" />
        <div className="filter-row">
          <Dropdown label="Creator" value={creator} onChange={reset(setCreator)} options={[{ value: 'all', label: 'All creators' }, ...creators.map((c) => ({ value: c.id, label: c.name }))]} />
          <Dropdown label="Storyline" value={arc} onChange={reset(setArc)} options={[{ value: 'all', label: 'All storylines' }, ...arcs.map((a) => ({ value: a.id, label: a.title }))]} />
          <Dropdown label="Order" value={order} onChange={reset(setOrder)} options={[{ value: 'asc', label: 'Oldest first' }, { value: 'desc', label: 'Newest first' }]} />
        </div>
        <p className="muted small">{filtered.length} uploads</p>
      </div>

      {filtered.length === 0 ? <EmptyState title="No episodes match" message="Try a different search or filter." /> : view === 'date' ? (
        <>
          <ol className="timeline">{sorted.slice(0, limit).map((v) => <Entry key={v.id} v={v} showArc />)}</ol>
          {limit < sorted.length && <div className="row" style={{ justifyContent: 'center', marginTop: 24 }}><Button onClick={() => setLimit((n) => n + PAGE)}>{t('Show more')} ({sorted.length - limit} left)</Button></div>}
        </>
      ) : (
        <div className="stack">
          {groups.map((g) => (
            <section key={g.arc.id} className="card stack">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <h3>{g.arc.id === 'none' ? g.arc.title : <Link to={ROUTES.arc(g.arc.id)} className="link">{g.arc.title}</Link>}</h3>
                <span className="muted small">{g.items.length} videos{g.arc.startDate ? ` · from ${formatDate(g.arc.startDate)}` : ''}</span>
              </div>
              <ol className="timeline">{g.items.map((v) => <Entry key={v.id} v={v} />)}</ol>
            </section>
          ))}
        </div>
      )}
    </PageContainer>
  );
}
