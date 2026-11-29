import SearchInput from '../common/SearchInput';

export default function WikiSearch({ value, onChange, categories, category, onCategory }) {
  return (
    <div className="filters">
      <SearchInput value={value} onChange={onChange} placeholder="Search the wiki" label="Search wiki" />
      {categories.length > 0 && (
        <div className="row" role="group" aria-label="Category">
          {['all', ...categories].map((c) => <button key={c} type="button" className={`chip${category === c ? ' is-active' : ''}`} onClick={() => onCategory(c)}>{c === 'all' ? 'All categories' : c}</button>)}
        </div>
      )}
    </div>
  );
}
