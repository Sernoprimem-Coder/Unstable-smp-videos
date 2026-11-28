const creatorLabel = (creator) => ({ ParrotX2: 'Parrot', SpokeIsHere: 'Spoke' }[creator] || creator);
const creatorInitial = (creator) => creatorLabel(creator).slice(0, 1).toUpperCase();

function formatDate(value) {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

export default function VideoCard({ video, index }) {
  const tags = (video.tags || []).slice(0, 3);
  return (
    <a className="video-card" href={video.url} target="_blank" rel="noopener noreferrer" aria-label={'Watch ' + video.title + ' on YouTube'} style={{ '--card-index': index % 12 }}>
      <div className="video-thumbnail">
        {video.thumbnail
          ? <img src={video.thumbnail} alt="" loading={index < 8 ? 'eager' : 'lazy'} />
          : <div className="thumbnail-fallback">UNSTABLE SMP</div>}
        <div className="thumbnail-shade" />
        <span className="creator-badge">{creatorLabel(video.creator)}</span>
        <span className="play-button" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M9 6.8v10.4c0 .7.8 1.1 1.4.7l7.5-5.2a.9.9 0 0 0 0-1.4l-7.5-5.2c-.6-.4-1.4 0-1.4.7Z" /></svg>
        </span>
        <span className="thumbnail-corner" aria-hidden="true">↗</span>
      </div>
      <div className="video-card-content">
        <div className="video-meta">
          <span className="creator-avatar">{creatorInitial(video.creator)}</span>
          <span className="video-creator">{creatorLabel(video.creator)}</span>
          <span className="meta-dot">·</span>
          <time>{formatDate(video.date)}</time>
        </div>
        <h3>{video.title}</h3>
        <div className="video-tags">
          {tags.length ? tags.map((item) => <span className="tag-chip" key={item}>{item}</span>) : <span className="tag-chip tag-muted">Unstable SMP</span>}
        </div>
      </div>
    </a>
  );
}
