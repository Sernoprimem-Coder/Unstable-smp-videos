import TimelineEvent from './TimelineEvent';

export default function Timeline({ events }) {
  const sorted = [...events].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  return <ol className="timeline">{sorted.map((e) => <TimelineEvent key={e.id} event={e} />)}</ol>;
}
