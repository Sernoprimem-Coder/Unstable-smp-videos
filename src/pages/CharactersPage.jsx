import { useMemo, useState } from 'react';
import PageContainer from '../components/layout/PageContainer';
import CharacterCard from '../components/characters/CharacterCard';
import SearchInput from '../components/common/SearchInput';
import EmptyState from '../components/common/EmptyState';
import useArchive from '../hooks/useArchive';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { matchesQuery } from '../utils/normalizeSearch';
import useT from '../hooks/useT';
import { getStatus, isImmortal, STATUS_LABEL } from '../utils/characterStatus';

export default function CharactersPage() {
  const { characters, summaries } = useArchive();
  const t = useT();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const counts = useMemo(() => { const m = {}; summaries.forEach((s) => (s.characterIds || []).forEach((id) => { m[id] = (m[id] || 0) + 1; })); return m; }, [summaries]);
  const list = useMemo(() => [...characters].sort((a, b) => (counts[b.id] || 0) - (counts[a.id] || 0) || a.name.localeCompare(b.name)).filter((c) => (status === 'all' || (status === 'immortal' ? isImmortal(c.id) : getStatus(c.id)?.status === status)) && matchesQuery([c.name, c.description, ...(c.affiliations || [])], q)), [characters, counts, q, status]);
  useDocumentTitle('Characters');
  return (
    <PageContainer title="Characters" description="Profiles, affiliations and relationships.">
      {characters.length === 0 ? <EmptyState title="No characters yet" message="Add profiles to src/data/characters.json." /> : (
        <>
          <div className="filters"><SearchInput value={q} onChange={setQ} placeholder="Search characters" label="Search characters" />
            <div className="row" role="group" aria-label={t('Status')}>
              {['all', 'alive', 'dead', 'unknown', 'reformed', 'immortal'].map((k) => <button key={k} type="button" className={`chip${status === k ? ' is-active' : ''}`} aria-pressed={status === k} onClick={() => setStatus(k)}>{k === 'all' ? t('All') : t(STATUS_LABEL[k])}</button>)}
            </div>
          </div>
          {list.length ? <div className="card-grid">{list.map((c) => <CharacterCard key={c.id} character={c} />)}</div> : <EmptyState title="No characters match" />}
        </>
      )}
    </PageContainer>
  );
}
