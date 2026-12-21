import useT from '../../hooks/useT';
import '../../styles/footer-own.css';

export default function Footer() {
  const t = useT();
  return (
    <footer className="footer">
      <span>{t('Unofficial fan project, not affiliated with the creators. Videos belong to their creators.')}</span>
      <span className="footer-own">
        {t('© 2026 Unstable Archive. Original code and design by Sernoprimem-Coder, all rights reserved. Official site: unstable-archive.netlify.app.')}{' '}
        {t('Episode summaries and descriptions: Unstable Universe Wiki, CC BY-SA 3.0.')}
      </span>
    </footer>
  );
}
