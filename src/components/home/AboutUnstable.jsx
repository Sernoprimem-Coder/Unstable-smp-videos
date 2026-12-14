import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, Film, Heart, Swords, Users, X } from 'lucide-react';
import useArchive from '../../hooks/useArchive';

// The app icon on the home banner; opens an animated "All about Unstable SMP" sheet.
export default function AboutUnstable() {
  const [open, setOpen] = useState(false);
  const archive = useArchive();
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
            <img className="about-logo" src={icon} alt="" />
            <h2>Unstable SMP</h2>
            <div className="about-nums">
              <span><Film size={18} /><b>{archive.videos.length}</b>{L('videos', 'فيديو')}</span>
              <span><BookOpen size={18} /><b>{archive.arcs.length}</b>{L('arcs', 'قوس')}</span>
              <span><Users size={18} /><b>4</b>{L('creators', 'صنّاع')}</span>
            </div>
            {cards.map(([Icon, title, text], i) => (
              <article key={title} style={{ animationDelay: `${0.15 + i * 0.1}s` }}><i><Icon size={22} /></i><div><h3>{title}</h3><p>{text}</p></div></article>
            ))}
          </div>
        </div>, document.body)}
    </>
  );
}
