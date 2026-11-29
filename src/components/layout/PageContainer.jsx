import useT from '../../hooks/useT';

export default function PageContainer({ title, description, actions, children }) {
  const t = useT();
  return (
    <div className="page">
      {(title || description) && (
        <header className="page-header">
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
            {title && <h1>{t(title)}</h1>}
            {actions}
          </div>
          {description && <p>{t(description)}</p>}
        </header>
      )}
      {children}
    </div>
  );
}
