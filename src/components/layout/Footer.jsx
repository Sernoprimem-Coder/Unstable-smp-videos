import useT from '../../hooks/useT';

export default function Footer() {
  const t = useT();
  return (
    <footer className="footer">
      <span>{t('Unofficial fan project, not affiliated with the creators. Videos belong to their creators.')}</span>
    </footer>
  );
}
