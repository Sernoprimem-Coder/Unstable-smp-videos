export default function SearchBar({ value, onChange }) {
  return (
    <label className="search-box">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></svg>
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Search videos, creators, arcs..."
        aria-label="Search videos, creators, and tags"
      />
      {value && <button className="search-clear" type="button" onClick={() => onChange('')} aria-label="Clear search">×</button>}
    </label>
  );
}
