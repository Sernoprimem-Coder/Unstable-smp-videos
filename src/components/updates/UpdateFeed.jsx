import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, GitCommit, RefreshCw } from 'lucide-react';
import UpdateCard from './UpdateCard';
import Button from '../common/Button';
import Skeleton from '../common/Skeleton';
import ErrorState from '../common/ErrorState';
import EmptyState from '../common/EmptyState';
import useArchive from '../../hooks/useArchive';
import { fetchRecentCommits } from '../../services/githubService';
import { formatDateTime } from '../../utils/formatDate';
import T from '../common/T';

export default function UpdateFeed() {
  const { updates } = useArchive();
  const [tab, setTab] = useState('archive');
  const [state, setState] = useState({ status: 'idle', items: [], error: '' });

  const load = useCallback(() => {
    setState((s) => ({ ...s, status: 'loading', error: '' }));
    fetchRecentCommits(25).then((items) => setState({ status: 'ready', items, error: '' })).catch((e) => setState({ status: 'error', items: [], error: e.message }));
  }, []);
  useEffect(() => { if (tab === 'github' && state.status === 'idle') load(); }, [tab, state.status, load]);

  return (
    <div className="stack">
      <div className="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'archive'} className={`chip${tab === 'archive' ? ' is-active' : ''}`} onClick={() => setTab('archive')}><T>Archive updates</T></button>
        <button type="button" role="tab" aria-selected={tab === 'github'} className={`chip${tab === 'github' ? ' is-active' : ''}`} onClick={() => setTab('github')}><T>GitHub history</T></button>
      </div>
      {tab === 'archive' && (updates.length ? <div className="card-grid">{updates.map((u) => <UpdateCard key={u.id} update={u} />)}</div> : <EmptyState title="No updates yet" />)}
      {tab === 'github' && (
        <>
          {state.status === 'loading' && <Skeleton height={56} count={5} />}
          {state.status === 'error' && <ErrorState title="Couldn't load GitHub history" message={state.error} onRetry={load} />}
          {state.status === 'ready' && (
            <>
              <div><Button size="sm" icon={RefreshCw} onClick={load}><T>Refresh</T></Button></div>
              <ul className="stack">
                {state.items.map((c) => (
                  <li key={c.sha} className="card row" style={{ justifyContent: 'space-between' }}>
                    <div className="row" style={{ flexWrap: 'nowrap' }}><GitCommit size={18} className="gold" aria-hidden="true" /><div><div>{c.message}</div><div className="muted small">{c.author} - {formatDateTime(c.date)}</div></div></div>
                    <a className="link small" href={c.url} target="_blank" rel="noreferrer noopener" aria-label={`Open commit ${c.sha.slice(0, 7)}`}><ExternalLink size={14} /> {c.sha.slice(0, 7)}</a>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </div>
  );
}
