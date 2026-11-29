import { useMemo, useState } from 'react';
import PageContainer from '../components/layout/PageContainer';
import WikiCard from '../components/wiki/WikiCard';
import WikiSearch from '../components/wiki/WikiSearch';
import EmptyState from '../components/common/EmptyState';
import useArchive from '../hooks/useArchive';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { getWikiCategories, searchLocalWiki } from '../services/wikiService';

export default function WikiPage() {
  const { wiki } = useArchive();
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('all');
  const categories = useMemo(() => getWikiCategories(wiki), [wiki]);
  const results = useMemo(() => searchLocalWiki(wiki, q, category), [wiki, q, category]);
  useDocumentTitle('Wiki');
  return (
    <PageContainer title="Wiki" description="Community knowledge about Unstable SMP. Entries are labeled community or creator-confirmed.">
      {wiki.length === 0 ? <EmptyState title="No wiki articles yet" message="Add articles to src/data/wiki.json." /> : (
        <>
          <WikiSearch value={q} onChange={setQ} categories={categories} category={category} onCategory={setCategory} />
          {results.length ? <div className="card-grid">{results.map((a) => <WikiCard key={a.id} article={a} />)}</div> : <EmptyState title="No articles match" message="Try a different search or category." />}
        </>
      )}
    </PageContainer>
  );
}
