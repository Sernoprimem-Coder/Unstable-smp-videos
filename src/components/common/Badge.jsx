import useT from '../../hooks/useT';

export default function Badge({ variant, children, className = '' }) {
  const t = useT();
  return <span className={`badge${variant ? ` badge-${variant}` : ''} ${className}`.trim()}>{typeof children === 'string' ? t(children) : children}</span>;
}
