import { useMemo, useState } from 'react';
import { MapPin } from 'lucide-react';
import SearchInput from '../common/SearchInput';
import EmptyState from '../common/EmptyState';
import useArchive from '../../hooks/useArchive';
import { matchesQuery } from '../../utils/normalizeSearch';
import T from '../common/T';
import CoordMap from './CoordMap';
import LANDMARKS from '../../data/landmarks.json';

// Region directory by dimension. Reference data only: exact coordinates are not verified.
export default function Atlas({ initialMapId }) {
  const { maps, locations } = useArchive();
  const [mapId, setMapId] = useState(maps.find((m) => m.id === initialMapId)?.id || maps[0]?.id);
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState(null);
  const map = maps.find((m) => m.id === mapId);
  const regions = useMemo(() => locations.filter((l) => l.mapId === mapId && matchesQuery([l.name, l.description, ...(l.landmarks || [])], q)), [locations, mapId, q]);
  const pins = useMemo(() => LANDMARKS.filter((l) => l.mapId === mapId), [mapId]);
  const picked = regions.find((r) => r.id === selected);
  if (!map) return <EmptyState title="No maps yet" />;
  return (
    <div className="stack">
      <div className="row" role="tablist" aria-label="Dimension">
        {maps.map((m) => <button key={m.id} type="button" role="tab" aria-selected={m.id === mapId} className={`chip${m.id === mapId ? ' is-active' : ''}`} onClick={() => { setMapId(m.id); setSelected(null); }}>{m.name}</button>)}
      </div>
      <SearchInput value={q} onChange={setQ} placeholder="Search regions and landmarks" label="Search regions and landmarks" />
      {pins.length > 0 && <CoordMap key={mapId} landmarks={pins} query={q} />}
      <p className="muted small">{regions.length} {regions.length === 1 ? 'region' : 'regions'}</p>
      {regions.length === 0 ? <EmptyState title="No matching places" message="Try another name or dimension." /> : (
        <div className="card-grid">
          {regions.map((r) => (
            <button key={r.id} type="button" className={`card card-link region${selected === r.id ? ' is-selected' : ''}`} onClick={() => setSelected(selected === r.id ? null : r.id)} aria-pressed={selected === r.id}>
              <h3>{r.name}</h3>
              <p className="secondary small">{r.description}</p>
              {r.landmarks?.length > 0 && <><span className="muted small"><T>Landmarks</T></span><div className="tag-list">{r.landmarks.map((l) => <span key={l} className="badge badge-gold"><MapPin size={11} aria-hidden="true" />{l}</span>)}</div></>}
            </button>
          ))}
        </div>
      )}
      {picked && <p className="muted small" role="status"><T>Community map reference · exact coordinates are not verified.</T></p>}
    </div>
  );
}
