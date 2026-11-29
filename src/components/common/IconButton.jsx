import useT from '../../hooks/useT';

export default function IconButton({ icon: Icon, label, active, className = '', size = 20, ...rest }) {
  const t = useT();
  return (
    <button type="button" className={`icon-btn${active ? ' is-active' : ''} ${className}`.trim()} aria-label={t(label)} title={t(label)} aria-pressed={active === undefined ? undefined : !!active} {...rest}>
      <Icon size={size} aria-hidden="true" />
    </button>
  );
}
