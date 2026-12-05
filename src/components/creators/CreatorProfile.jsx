import { ExternalLink, Users } from 'lucide-react';
import { useState } from 'react';
import CreatorAvatar from './CreatorAvatar';
import Button from '../common/Button';
import Badge from '../common/Badge';
import useArchive from '../../hooks/useArchive';
import { getCreatorStats } from '../../services/archiveService';
import { formatDate } from '../../utils/formatDate';
import T from '../common/T';
import useT from '../../hooks/useT';
import useSettings from '../../hooks/useSettings';
import useChannelSubs from '../../hooks/useChannelSubs';
import RollingNumber from '../common/RollingNumber';

export default function CreatorProfile({ creator }) {
  const archive = useArchive();
  const t = useT();
  const { language } = useSettings();
  const subs = useChannelSubs(creator.channelId, creator.handle);
  const s = getCreatorStats(archive, creator.id);
  const [bannerOk, setBannerOk] = useState(true);
  const banner = creator.banner && bannerOk ? (/^(https?:|data:|\/)/.test(creator.banner) ? creator.banner : `${import.meta.env.BASE_URL}${creator.banner}`) : null;
  return (
    <section className="stack creator-profile">
      {banner && (
        <div className="creator-banner">
          <img src={banner} alt="" onError={() => setBannerOk(false)} />
        </div>
      )}
      <div className={`creator-head${banner ? ' has-banner' : ''}`}><CreatorAvatar creator={creator} size={banner ? 96 : 84} className="creator-avatar-lg" /><div className="creator-title"><h1>{creator.name}</h1>{creator.verified ? <Badge variant="success"><T>Verified channel</T></Badge> : null}{subs != null && <span className="meta-subs"><Users size={15} aria-hidden="true" /><RollingNumber value={subs} language={language} /><small>{t('subscribers')}</small></span>}</div></div>
      {creator.description && <p className="prose">{creator.description}</p>}
      {creator.channelUrl && <div><Button icon={ExternalLink} href={creator.channelUrl}><T>Open channel</T></Button></div>}
      <div className="stat-grid">
        <div className="stat"><strong>{s.videoCount}</strong><span><T>Videos archived</T></span></div>
        <div className="stat"><strong>{s.arcIds.length}</strong><span><T>Story arcs</T></span></div>
        <div className="stat"><strong style={{ fontSize: '1.2rem' }}>{s.latest ? formatDate(s.latest.uploadDate) : 'None yet'}</strong><span><T>Latest upload</T></span></div>
        <div className="stat"><strong style={{ fontSize: '1.2rem' }}>{s.first ? formatDate(s.first.uploadDate) : 'None yet'}</strong><span><T>Earliest upload</T></span></div>
      </div>
    </section>
  );
}
