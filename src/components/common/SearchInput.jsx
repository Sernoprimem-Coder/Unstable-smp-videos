import { Search, X } from 'lucide-react';
import useT from '../../hooks/useT';

export default function SearchInput({ value, onChange, placeholder = 'Search', label = 'Search', ...rest }) {
  const t = useT();
  return (
    <div className="search-input">
      <Search size={16} aria-hidden="true" />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={t(placeholder)} aria-label={t(label)} {...rest} />
      {value && <button type="button" className="clear" aria-label={t('Clear search')} onClick={() => onChange('')}><X size={16} /></button>}
    </div>
  );
}
