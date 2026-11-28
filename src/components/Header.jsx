import SearchBar from './SearchBar.jsx';

export default function Header({ search, onSearch }) {
  return (
    <header className="site-header">
      <div className="header-inner">
        <a className="brand" href="#top" aria-label="Unstable Archive home">
          <span className="brand-mark" aria-hidden="true"><span /><span /><span /></span>
          <span className="brand-name">UNSTABLE <b>ARCHIVE</b></span>
        </a>
        <div className="header-tools">
          <SearchBar value={search} onChange={onSearch} />
          <a className="header-index-link" href="#library-title">Browse archive <span aria-hidden="true">↗</span></a>
        </div>
      </div>
    </header>
  );
}
