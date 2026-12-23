import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, Film, Heart, Swords, Users, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import CreatorAvatar from '../creators/CreatorAvatar';
import { creatorName } from '../../services/archiveService';
import { ROUTES } from '../../config/routes';
import useSettings from '../../hooks/useSettings';
import useArchive from '../../hooks/useArchive';

const IDS = ['wemmbu', 'parrot', 'spoke', 'flamefrags'];

// Round creator buttons with their colour ring; used on the banner and inside the About sheet.
export function CreatorStrip({ named, onPick }) {
  const archive = useArchive();
  const ids = [...new Set(archive.videos.map((v) => v.creatorId))].sort((a, b) => IDS.indexOf(a) - IDS.indexOf(b));
  return (
    <div className={`creator-strip${named ? ' named' : ''}`}>
      {ids.map((id) => (
        <Link key={id} to={ROUTES.creator(id)} className={`c-${id}`} onClick={onPick} aria-label={creatorName(archive, id)}>
          <CreatorAvatar creator={archive.index.creators[id] || { name: id }} size={named ? 60 : 48} />
          {named && <span>{creatorName(archive, id)}<small>{archive.videos.filter((v) => v.creatorId === id).length}</small></span>}
        </Link>
      ))}
    </div>
  );
}

// Counts from 0 up to n when it appears.
function Count({ n }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let frame;
    const start = performance.now();
    const step = (now) => { const p = Math.min(1, Math.max(0, (now - start) / 900)); setV(Math.round(n * (1 - (1 - p) ** 3))); if (p < 1) frame = requestAnimationFrame(step); };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [n]);
  return <b>{v}</b>;
}

// The app icon on the home banner; opens an animated "All about Unstable SMP" sheet.
export default function AboutUnstable() {
  // Opens by itself once each time the app is opened (not again while moving between pages).
  const { autoAbout } = useSettings();
  const [open, setOpen] = useState(() => { false /* the opening animation (LaunchShow) introduces the app once; this card opens from its button only */ });
  useEffect(() => { try { sessionStorage.setItem('ua:about-seen', '1'); } catch { /* no storage */ } }, []);
  const archive = useArchive();
  const close = () => setOpen(false);
  const ar = document.documentElement.dir === 'rtl';
  const L = (en, a) => (ar ? a : en);
  const icon = `${import.meta.env.BASE_URL}icons/icon-192.png`;
  useEffect(() => {
    if (!open) return undefined;
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [open]);
  const cards = [
    [Swords, L('What is Unstable SMP?', 'ما هو Unstable SMP؟'), L('A staged, story-driven Minecraft server: alliances, wars, traps and glitches that play out like a series.', 'سيرفر ماينكرافت قصصي: تحالفات وحروب وفخاخ وثغرات تُروى كأنها مسلسل.')],
    [Users, L('Who tells the story?', 'من يروي القصة؟'), L('This archive follows Wemmbu, Parrot, Spoke and FlameFrags, each from their own point of view.', 'يتابع هذا الأرشيف Wemmbu و Parrot و Spoke و FlameFrags، كلٌّ من وجهة نظره.')],
    [BookOpen, L('What is this app for?', 'لماذا هذا التطبيق؟'), L('To watch the videos in order, follow story arcs, read the wiki and never miss a new upload.', 'لمشاهدة الفيديوهات بالترتيب ومتابعة أقواس القصة وقراءة الموسوعة ومعرفة كل جديد.')],
    [Heart, L('Made by fans', 'من إعداد المعجبين'), L('An unofficial fan project, not affiliated with the creators.', 'مشروع غير رسمي من المعجبين، ولا يتبع صنّاع المحتوى.')],
  ];
  return (
    <>
      <button type="button" className="about-btn" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={L('About Unstable SMP', 'عن Unstable SMP')}><img src={icon} alt="" /></button>
      {open && createPortal(
        <div className="about-back" onClick={() => setOpen(false)}>
          <div className="about" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="about-x" autoFocus onClick={() => setOpen(false)} aria-label={L('Close', 'إغلاق')}><X size={20} /></button>
            <img className="about-cover" src={`${import.meta.env.BASE_URL}banners/unstable-universe.jpg`} alt="Unstable Universe" />
            <img className="about-logo" src={icon} alt="" />
            <h2>Unstable SMP</h2>
            <div className="about-nums">
              <span><Film size={18} /><Count n={archive.videos.length} />{L('videos', 'فيديو')}</span>
              <span><BookOpen size={18} /><Count n={archive.arcs.length} />{L('arcs', 'قوس')}</span>
              <span><Users size={18} /><Count n={4} />{L('creators', 'صنّاع')}</span>
            </div>
            <CreatorStrip named onPick={close} />
            {cards.map(([Icon, title, text], i) => (
              <article key={title} style={{ animationDelay: `${0.15 + i * 0.1}s` }}><i><Icon size={22} /></i><div><h3>{title}</h3><p>{text}</p></div></article>
            ))}
            <Link className="about-go" to={ROUTES.videos} onClick={close}>▶ {L('Start watching', 'ابدأ المشاهدة')}</Link>
          </div>
        </div>, document.body)}
    </>
  );
}
