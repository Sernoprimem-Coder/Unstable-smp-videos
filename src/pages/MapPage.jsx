import { useParams } from 'react-router-dom';
import PageContainer from '../components/layout/PageContainer';
import Atlas from '../components/maps/Atlas';
import MapViewer from '../components/maps/MapViewer';
import LocationDetails from '../components/maps/LocationDetails';
import EmptyState from '../components/common/EmptyState';
import Button from '../components/common/Button';
import useArchive from '../hooks/useArchive';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { ROUTES } from '../config/routes';
import T from '../components/common/T';

export default function MapPage() {
  const { mapId } = useParams();
  const archive = useArchive();
  const map = archive.index.maps[mapId];
  useDocumentTitle(map?.name || 'Map not found');
  if (!map) return <PageContainer><EmptyState title="Map not found" action={<Button to={ROUTES.maps}><T>All maps</T></Button>} /></PageContainer>;
  if (!map.image) return <PageContainer title={`${map.name} regions`} description={`${map.description} Exact coordinates are not verified.`}><Atlas initialMapId={map.id} /></PageContainer>;
  const locations = archive.locations.filter((l) => l.mapId === map.id);
  const pins = locations.filter((l) => l.coordinates).map((l) => ({ id: l.id, label: l.name, x: l.coordinates.x, y: l.coordinates.y }));
  const jump = (p) => document.getElementById(`loc-${p.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  return (
    <PageContainer title={map.name} description={map.description}>
      <div className="split">
        {map.image ? <MapViewer image={map.image} name={map.name} pins={pins} onPinClick={jump} /> : <EmptyState title="No map image" />}
        <div className="stack">
          {locations.length ? locations.map((l) => <LocationDetails key={l.id} location={l} />) : <p className="muted"><T>No locations are linked to this map.</T></p>}
        </div>
      </div>
    </PageContainer>
  );
}
