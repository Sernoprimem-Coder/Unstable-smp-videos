import { Heart, LayoutGrid, List, RotateCcw } from 'lucide-react';
import useT from '../../hooks/useT';
import VideoSearch from './VideoSearch';
import Dropdown from '../common/Dropdown';
import Button from '../common/Button';
import IconButton from '../common/IconButton';
import useArchive from '../../hooks/useArchive';
import { SORT_OPTIONS } from '../../utils/sortVideos';
import T from '../common/T';
import CreatorAvatar from '../creators/CreatorAvatar';

const WATCH_OPTIONS = [
  { value: 'all', label: 'All videos' },
  { value: 'unwatched', label: 'Unwatched' },
  { value: 'watched', label: 'Watched' },
];

export default function VideoFilters({ filters, setFilter, reset, isFiltered, total, shown, hideCreators = false }) {
  const t = useT();
  const archive = useArchive();
  const arcOptions = [{ value: 'all', label: t('All arcs') }, ...archive.arcs.map((a) => ({ value: a.id, label: a.title }))];
  return (
    <section className="filters" aria-label={t('Video filters')}>
      {!hideCreators && (
        <div className="row" role="group" aria-label={t('Creator')}>
          <button type="button" className={`chip${filters.creator === 'all' ? ' is-active' : ''}`} onClick={() => setFilter('creator', 'all')}>{t('All creators')}</button>
          {archive.creators.map((c) => (
            <button key={c.id} type="button" className={`chip chip-creator${filters.creator === c.id ? ' is-active' : ''}`} onClick={() => setFilter('creator', c.id)}><CreatorAvatar creator={c} size={24} />{c.name}</button>
          ))}
        </div>
      )}
      <VideoSearch value={filters.q} onChange={(v) => setFilter('q', v)} />
      <div className="filter-row">
        <Dropdown label="Sort" value={filters.sort} options={SORT_OPTIONS} onChange={(v) => setFilter('sort', v)} />
        <Dropdown label="Arc" value={filters.arc} options={arcOptions} onChange={(v) => setFilter('arc', v)} />
        <Dropdown label="Status" value={filters.watched} options={WATCH_OPTIONS} onChange={(v) => setFilter('watched', v)} />
      </div>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span className="muted small" aria-live="polite">{shown === total ? `${total} ${t('videos')}` : `${shown} / ${total} ${t('videos')}`}</span>
        <div className="row">
          <Button size="sm" icon={Heart} active={filters.fav === '1'} onClick={() => setFilter('fav', filters.fav === '1' ? '0' : '1')}><T>Favorites</T></Button>
          {isFiltered && <Button size="sm" variant="ghost" icon={RotateCcw} onClick={reset}><T>Reset</T></Button>}
          <IconButton icon={LayoutGrid} label="Grid view" active={filters.view === 'grid'} onClick={() => setFilter('view', 'grid')} />
          <IconButton icon={List} label="List view" active={filters.view === 'list'} onClick={() => setFilter('view', 'list')} />
        </div>
      </div>
    </section>
  );
}
