import { Lock, Medal } from 'lucide-react';
import useArchive from '../../hooks/useArchive';
import useWatchHistory from '../../hooks/useWatchHistory';
import useT from '../../hooks/useT';

export default function Achievements() {
  const archive = useArchive();
  const { history } = useWatchHistory();
  const t = useT();
  const watchedIds = Object.entries(history || {}).filter(([, h]) => h.watched).map(([id]) => id);
  const arcs = new Set(watchedIds.flatMap((id) => archive.index.videos[id]?.arcIds || []));
  const list = [
    ['First steps', watchedIds.length >= 1, 'Watch 1 episode'],
    ['Arc explorer', arcs.size >= 3, 'Watch 3 different arcs'],
    ['Ten down', watchedIds.length >= 10, 'Watch 10 episodes'],
    ['Lore keeper', watchedIds.length >= 25, 'Watch 25 episodes'],
    ['Archive master', watchedIds.length >= 100, 'Watch 100 episodes'],
  ];
  return (
    <section className="section" aria-label={t('Achievements')}>
      <div className="section-head"><h2>{t('Achievements')}</h2><span className="muted small">{list.filter((a) => a[1]).length}/{list.length}</span></div>
      <div className="achievements">
        {list.map(([name, ok, hint]) => (
          <div key={name} className={`card achievement${ok ? ' is-unlocked' : ''}`}>
            {ok ? <Medal size={22} aria-hidden="true" /> : <Lock size={22} aria-hidden="true" />}
            <div><strong>{t(name)}</strong><div className="muted small">{t(hint)}</div></div>
            <span className="badge">{t(ok ? 'Unlocked' : 'Locked')}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
