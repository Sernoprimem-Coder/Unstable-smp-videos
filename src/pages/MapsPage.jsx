import PageContainer from '../components/layout/PageContainer';
import Atlas from '../components/maps/Atlas';
import useArchive from '../hooks/useArchive';
import useDocumentTitle from '../hooks/useDocumentTitle';
import T from '../components/common/T';
import Button from '../components/common/Button';
import { ExternalLink } from 'lucide-react';

const WIKI = 'https://unstable-universe-mc.fandom.com/wiki/';

export default function MapsPage() {
  const { maps } = useArchive();
  useDocumentTitle('World atlas');
  return (
    <PageContainer title="World atlas" description="Regions and landmarks by dimension, from the community map overview. Exact coordinates are not verified.">
      {maps.some((m) => m.image) && <p className="muted small"><T>Maps with images are listed on their own pages.</T></p>}
      <section className="card stack" style={{ marginBottom: "var(--space-6)" }}>
        <h3 className="card-title"><T>Wiki interactive maps</T></h3>
        <p className="secondary small"><T>The wiki has its own interactive maps (Spawn Kingdom, Far Lands, Unstable Landmark Map), made by a wiki editor from travel speed and distance, so they are estimates too.</T></p>
        <div className="row">
          <Button icon={ExternalLink} href={`${WIKI}Special:AllMaps`}>All wiki maps</Button>
          <Button icon={ExternalLink} href={`${WIKI}Map:Unstable_Farlands_landmark_Map`}>Far Lands map</Button>
        </div>
      </section>
      <Atlas />
    </PageContainer>
  );
}
