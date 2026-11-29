export default function Skeleton({ height = 16, width = '100%', count = 1 }) {
  return Array.from({ length: count }, (_, i) => <div key={i} className="skeleton" style={{ height, width, marginTop: i ? 8 : 0 }} aria-hidden="true" />);
}
