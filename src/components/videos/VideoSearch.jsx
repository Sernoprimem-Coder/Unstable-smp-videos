import SearchInput from '../common/SearchInput';

export default function VideoSearch({ value, onChange }) {
  return <SearchInput value={value} onChange={onChange} placeholder="Search titles, tags, creators" label="Search videos" />;
}
