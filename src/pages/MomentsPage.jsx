import { useEffect, useMemo, useState } from 'react';
import PageContainer from '../components/layout/PageContainer';
import SearchInput from '../components/common/SearchInput';
import EmptyState from '../components/common/EmptyState';
import Button from '../components/common/Button';
import MomentCard from '../components/moments/MomentCard';
import useMoments from '../hooks/useMoments';
import useT from '../hooks/useT';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { matchesQuery } from '../utils/normalizeSearch';
import { TIER_LABEL } from '../utils/moments';

const PAGE = 36;

export default function MomentsPage() {
  const t = useT();
  const moments = useMoments();
  const [q, setQ] = useState('');
  const [tier, setTier] = useState('all');
  const [multi, setMulti] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  useEffect(() => setLimit(PAGE), [q, tier, multi]);
  const list = useMemo(() => moments.filter((m) => (tier === 'all' || m.tier === tier) && (!multi || m.viewpoints > 1) && matchesQuery([m.title, m.description], q)), [moments, q, tier, multi]);
  useDocumentTitle('Moments');
  return (
    <PageContainer title="Moments" description="Story events in order. Open one to see it from each creator's point of view.">
      <div className="filters">
        <SearchInput value={q} onChange={setQ} placeholder="Search moments" label="Search moments" />
        <div className="row" role="group" aria-label={t('Importance')}>
          {['all', 'key', 'notable', 'minor'].map((k) => <button key={k} type="button" className={`chip${tier === k ? ' is-active' : ''}`} aria-pressed={tier === k} onClick={() => setTier(k)}>{k === 'all' ? t('All') : t(TIER_LABEL[k])}</button>)}
          <button type="button" className={`chip${multi ? ' is-active' : ''}`} aria-pressed={multi} onClick={() => setMulti(!multi)}>{t('Several viewpoints')}</button>
        </div>
      </div>
      {list.length === 0 ? <EmptyState title="No moments match" /> : (
        <>
          <div className="card-grid">{list.slice(0, limit).map((m) => <MomentCard key={m.id} moment={m} />)}</div>
          {list.length > limit && <div className="row" style={{ justifyContent: 'center', marginTop: 16 }}><Button onClick={() => setLimit(limit + PAGE)}>{t('Show more')}</Button></div>}
        </>
      )}
      <p className="muted small" style={{ marginTop: 24 }}>{t('Events from unstable-atlas/timeline, based on the Unstable Universe Wiki (CC BY-SA 3.0).')}</p>
    </PageContainer>
  );
}
