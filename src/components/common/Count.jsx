import useT from '../../hooks/useT';

// <Count n={5} word="video" /> -> "5 videos" / "5 فيديوهات"
export default function Count({ n, word }) {
  const t = useT();
  return <>{n} {t(n === 1 ? word : `${word}s`)}</>;
}
