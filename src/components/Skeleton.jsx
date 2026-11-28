export default function Skeleton() {
  return (
    <div className="video-card skeleton-card" aria-hidden="true">
      <div className="skeleton-thumb shimmer" />
      <div className="skeleton-body">
        <div className="skeleton-line short shimmer" />
        <div className="skeleton-line long shimmer" />
        <div className="skeleton-line medium shimmer" />
        <div className="skeleton-chips"><span className="shimmer" /><span className="shimmer" /></div>
      </div>
    </div>
  );
}
