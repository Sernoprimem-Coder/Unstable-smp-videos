import Dropdown from './Dropdown.jsx';

export default function FilterBar({
  creator, setCreator, sort, setSort, tag, setTag,
  creators, creatorLabel, tags, onClear, hasFilters
}) {
  const creatorOptions = [
    { value: 'all', label: 'All creators' },
    ...creators.map((name) => ({ value: name, label: creatorLabel(name) }))
  ];
  const sortOptions = [
    { value: 'newest', label: 'Newest first' },
    { value: 'oldest', label: 'Oldest first' },
    { value: 'az', label: 'Title A–Z' }
  ];
  const tagOptions = [
    { value: 'all', label: 'All tags' },
    ...tags.map((name) => ({ value: name, label: name }))
  ];

  return (
    <div className="filter-panel" aria-label="Video filters">
      <div className="filter-controls">
        <Dropdown label="CREATOR" value={creator} options={creatorOptions} onChange={setCreator} />
        <Dropdown label="SORT BY" value={sort} options={sortOptions} onChange={setSort} />
        <Dropdown label="STORY TAG" value={tag} options={tagOptions} onChange={setTag} />
      </div>
      <button type="button" className="clear-filters" onClick={onClear} disabled={!hasFilters}>
        <span aria-hidden="true">↺</span> Clear filters
      </button>
    </div>
  );
}
