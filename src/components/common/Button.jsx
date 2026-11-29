import { Link } from 'react-router-dom';
import useT from '../../hooks/useT';

export default function Button({ variant = 'outline', size, icon: Icon, to, href, active, className = '', children, ...rest }) {
  const t = useT();
  const cls = `btn btn-${variant}${size === 'sm' ? ' btn-sm' : ''}${active ? ' is-active' : ''} ${className}`.trim();
  const content = (<>{Icon && <Icon size={size === 'sm' ? 15 : 17} aria-hidden="true" />}{typeof children === 'string' ? t(children) : children}</>);
  if (to) return <Link to={to} className={cls} {...rest}>{content}</Link>;
  if (href) return <a href={href} className={cls} target="_blank" rel="noreferrer noopener" {...rest}>{content}</a>;
  return <button type="button" className={cls} {...rest}>{content}</button>;
}
