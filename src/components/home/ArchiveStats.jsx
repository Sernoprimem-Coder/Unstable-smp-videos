import { BookOpen, Film, GitBranch, Map, UserRound } from 'lucide-react';
import useArchive from '../../hooks/useArchive';
import useT from '../../hooks/useT';
import CountUp from '../common/CountUp';

export default function ArchiveStats() {
  const t = useT();
  const { stats } = useArchive();
  const items = [['Videos', stats.videos, Film], ['Story arcs', stats.arcs, GitBranch], ['Characters', stats.characters, UserRound], ['Wiki pages', stats.wiki, BookOpen], ['Maps', stats.maps, Map]];
  return (
    <section className="section" aria-label="Archive statistics">
      <div className="stat-grid">
        {items.map(([label, value, Icon]) => (
          <div key={label} className="stat stat-tile">
            <span className="stat-icon"><Icon size={18} aria-hidden="true" /></span>
            <strong><CountUp value={value} /></strong>
            <span className="stat-label">{t(label)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
