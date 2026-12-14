import CollectionsHub from './CollectionsHub';
import useT from '../../hooks/useT';

// The home page's recent-videos section is now "Video collections": new this week, creator statistics, events and series.
export default function RecentUploads() {
  const t = useT();
  return (
    <section className="section">
      <div className="section-head"><h2>{t('Video collections')}</h2></div>
      <CollectionsHub />
    </section>
  );
}
