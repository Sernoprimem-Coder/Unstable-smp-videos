import { useMemo, useState } from 'react';
import videos from './data/videos.json';
import Header from './components/Header.jsx';
import FilterBar from './components/FilterBar.jsx';
import VideoGrid from './components/VideoGrid.jsx';
import Footer from './components/Footer.jsx';

const CREATOR_NAMES = ['Wemmbu', 'ParrotX2', 'SpokeIsHere', 'FlameFrags'];
const creatorLabel = (name) => ({
  ParrotX2: 'Parrot',
  SpokeIsHere: 'Spoke'
}[name] || name);

export default function App() {
  const [search, setSearch] = useState('');
  const [creator, setCreator] = useState('all');
  const [sort, setSort] = useState('newest');
  const [tag, setTag] = useState('all');

  const tags = useMemo(() => [...new Set(videos.flatMap((video) => video.tags || []))]
    .filter(Boolean).sort((a, b) => a.localeCompare(b)), []);

  const filteredVideos = useMemo(() => {
    const query = search.trim().toLowerCase();
    const result = videos.filter((video) => {
      const matchesSearch = !query || [
        video.title, video.creator, ...(video.tags || [])
      ].join(' ').toLowerCase().includes(query);
      const matchesCreator = creator === 'all' || video.creator === creator;
      const matchesTag = tag === 'all' || (video.tags || []).includes(tag);
      return matchesSearch && matchesCreator && matchesTag;
    });

    return result.sort((a, b) => {
      if (sort === 'az') return a.title.localeCompare(b.title);
      const aDate = Date.parse(a.date) || 0;
      const bDate = Date.parse(b.date) || 0;
      return sort === 'oldest' ? aDate - bDate : bDate - aDate;
    });
  }, [search, creator, sort, tag]);

  const clearFilters = () => {
    setSearch('');
    setCreator('all');
    setSort('newest');
    setTag('all');
  };

  return (
    <div className="app-shell">
      <Header search={search} onSearch={setSearch} />
      <main className="page-wrap">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <span className="eyebrow"><span className="eyebrow-line" /> THE UNSTABLE SMP ARCHIVE</span>
            <h1 id="hero-title">Every story has<br /><em>a beginning.</em></h1>
            <p>A searchable library of the moments, rivalries, and stories that shaped the Unstable SMP.</p>
          </div>
          <div className="hero-stat" aria-label={videos.length + ' indexed videos'}>
            <span className="stat-number">{videos.length.toLocaleString()}</span>
            <span className="stat-label">INDEXED VIDEOS</span>
            <span className="stat-rule" />
            <span className="stat-caption">One world. Many perspectives.</span>
          </div>
          <div className="hero-orbit orbit-one" />
          <div className="hero-orbit orbit-two" />
        </section>

        <section className="library-section" aria-labelledby="library-title">
          <div className="section-heading">
            <div>
              <span className="section-kicker">THE LIBRARY</span>
              <h2 id="library-title">Explore the archive</h2>
            </div>
            <span className="result-count"><strong>{filteredVideos.length.toLocaleString()}</strong> videos</span>
          </div>
          <FilterBar
            creator={creator} setCreator={setCreator}
            sort={sort} setSort={setSort}
            tag={tag} setTag={setTag}
            creators={CREATOR_NAMES} creatorLabel={creatorLabel}
            tags={tags} onClear={clearFilters}
            hasFilters={Boolean(search || creator !== 'all' || tag !== 'all' || sort !== 'newest')}
          />
          <VideoGrid videos={filteredVideos} />
        </section>
      </main>
      <Footer />
    </div>
  );
}
