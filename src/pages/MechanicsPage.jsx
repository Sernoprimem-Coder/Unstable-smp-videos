import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock } from 'lucide-react';
import PageContainer from '../components/layout/PageContainer';
import SearchInput from '../components/common/SearchInput';
import EmptyState from '../components/common/EmptyState';
import Thumbnail from '../components/common/Thumbnail';
import CreatorAvatar from '../components/creators/CreatorAvatar';
import useArchive from '../hooks/useArchive';
import useMomentTimes from '../hooks/useMomentTimes';
import { creatorName } from '../services/archiveService';
import useMoments from '../hooks/useMoments';
import useT from '../hooks/useT';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { matchesQuery } from '../utils/normalizeSearch';
import { momentsForKeywords, momentRange } from '../utils/moments';
import { ROUTES } from '../config/routes';
import mechanics from '../data/mechanics.json';

export default function MechanicsPage() {
  const t = useT();
  const moments = useMoments();
  const archive = useArchive();
  const { saved } = useMomentTimes();
  const [q, setQ] = useState('');
  const list = useMemo(() => mechanics.filter((m) => matchesQuery([m.name, m.summary, ...m.points], q)), [q]);
  useDocumentTitle('Mechanics');
  return (
    <PageContainer title="Mechanics" description="The weapons, traps and tricks that keep showing up in the story.">
      <div className="filters"><SearchInput value={q} onChange={setQ} placeholder="Search mechanics" label="Search mechanics" /></div>
      {list.length === 0 ? <EmptyState title="No mechanics match" /> : (
        <div className="stack">
          {list.map((m) => {
            const seen = momentsForKeywords(moments, m.keywords);
            return (
              <details key={m.id} className="card mech" id={m.id}>
                <summary><strong>{m.name}</strong><span className="secondary small">{m.summary}</span></summary>
                <div className="stack mech-body">
                  <ul className="mech-points">{m.points.map((p) => <li key={p}>{p}</li>)}</ul>
                  {seen.length > 0 && (
                    <div className="stack">
                      <span className="muted small">{t('Seen in these moments')}</span>
                      {seen.map((s) => {
                        const v = s.videos[0];
                        const range = momentRange(s, v, saved);
                        const ids = Object.keys(s.byCreator);
                        return (
                          <Link key={s.id} className="link spoiler-item mech-moment" to={v ? ROUTES.video(v.id) : ROUTES.moment(s.id)} state={v && range ? { autoplay: true, start: range.start } : undefined}>
                            {v && <span className="mm-thumb"><Thumbnail video={v} alt="" /></span>}
                            <span className="mm-info">
                              <span className="mm-title">#{s.num} · {s.short}{range && <span className="mm-time"><Clock size={12} aria-hidden="true" />{range.label}</span>}</span>
                              {ids.length > 0 && (
                                <span className="mm-creators">
                                  {ids.map((id) => (
                                    <span key={id} className="mm-creator">
                                      <CreatorAvatar creator={archive.index.creators[id] || { name: creatorName(archive, id) }} size={20} />
                                      <span>{creatorName(archive, id)}</span>
                                    </span>
                                  ))}
                                </span>
                              )}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              </details>
            );
          })}
        </div>
      )}
      <p className="muted small" style={{ marginTop: 24 }}>{t('Based on the Unstable Universe Wiki (via unstable-atlas/timeline), fan sites and the Orbital+ mod page.')}</p>
    </PageContainer>
  );
}
