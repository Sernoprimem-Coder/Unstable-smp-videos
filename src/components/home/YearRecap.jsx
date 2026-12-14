import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import useArchive from '../../hooks/useArchive';
import useWatchHistory from '../../hooks/useWatchHistory';
import { creatorName } from '../../services/archiveService';
import { parseDuration } from '../../utils/formatDuration';
import { readSession } from '../../utils/session';

const COLORS = { wemmbu: '#b57cff', parrot: '#5ccfff', spoke: '#4fd18b', flamefrags: '#ff5468' };

export default function YearRecap() {
  const archive = useArchive();
  const { history } = useWatchHistory();
  const [step, setStep] = useState(-1);
  const ar = document.documentElement.dir === 'rtl';
  const L = (en, a) => (ar ? a : en);
  const year = new Date().getFullYear();

  let seconds = 0;
  let count = 0;
  const per = {};
  Object.entries(history).forEach(([id, e]) => {
    const v = archive.index.videos[id];
    if (!v || new Date(e.updatedAt).getFullYear() !== year) return;
    const s = e.watched ? e.duration || parseDuration(v.duration) || 0 : e.progress || 0;
    seconds += s;
    count += 1;
    per[v.creatorId] = (per[v.creatorId] || 0) + s;
  });
  const top = Object.keys(per).sort((a, b) => per[b] - per[a])[0];
  const name = top ? creatorName(archive, top) : '–';
  const color = COLORS[top] || '#d6ad63';
  const avatar = top && `${import.meta.env.BASE_URL}avatars/${top}.png`;
  const hours = (seconds / 3600).toFixed(seconds < 36000 ? 1 : 0);
  const session = readSession();
  const longest = session.year === year ? Math.round((session.longest || 0) / 60) : 0;
  const slides = [
    [L('Hours watched', 'ساعات المشاهدة'), hours, L(`${count} videos`, `${count} فيديو`)],
    [L('Your top creator', 'صانعك المفضل'), name, `${((per[top] || 0) / 3600).toFixed(1)} ${L('hours', 'ساعة')}`],
    [L('Longest session', 'أطول جلسة'), longest ? `${longest}` : '–', longest ? L('minutes non-stop', 'دقيقة متواصلة') : L('Counted from your next watch', 'تُحسب من مشاهدتك القادمة')],
  ];

  useEffect(() => {
    if (step < 0 || step >= slides.length) return undefined;
    const timer = setTimeout(() => setStep(step + 1), 3500);
    return () => clearTimeout(timer);
  }, [step]);

  async function share() {
    const c = document.createElement('canvas');
    c.width = 1080; c.height = 1920;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 1080, 1920);
    bg.addColorStop(0, '#2b1650'); bg.addColorStop(1, '#09080f');
    g.fillStyle = bg; g.fillRect(0, 0, 1080, 1920);
    g.textAlign = 'center'; g.direction = ar ? 'rtl' : 'ltr';
    const text = (t, y, size, fill = '#fff') => { g.fillStyle = fill; g.font = `800 ${size}px system-ui, sans-serif`; g.fillText(t, 540, y, 980); };
    text(L(`My ${year} in Unstable`, `سنتي ${year} في Unstable`), 190, 72, '#d6ad63');
    if (avatar) {
      const img = new Image();
      img.src = avatar;
      await img.decode().catch(() => {});
      g.save(); g.beginPath(); g.arc(540, 480, 190, 0, 7); g.clip();
      if (img.width) g.drawImage(img, 350, 290, 380, 380);
      g.restore(); g.lineWidth = 16; g.strokeStyle = color; g.beginPath(); g.arc(540, 480, 190, 0, 7); g.stroke();
    }
    slides.forEach(([label, value, note], i) => {
      const y = 840 + i * 320;
      text(label, y, 46, '#b9b3cc'); text(value, y + 130, 130, i === 1 ? color : '#fff'); text(note, y + 200, 40, '#b9b3cc');
    });
    text('Unstable Archive', 1850, 40, '#d6ad63');
    c.toBlob(async (blob) => {
      const file = new File([blob], `unstable-${year}.png`, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
  }

  const end = step >= slides.length;
  return (
    <>
      <button type="button" className="year-card" onClick={() => setStep(0)}>
        <b>{L(`Your ${year} in Unstable`, `سنتك ${year} في Unstable`)}</b><span>▶ {L('Play your summary', 'شاهد ملخصك')}</span>
      </button>
      {step >= 0 && createPortal(
        <div className="year" style={{ '--cc': color }} role="dialog" aria-modal="true" onClick={() => !end && setStep(step + 1)}>
          <button type="button" className="year-x" autoFocus onClick={(e) => { e.stopPropagation(); setStep(-1); }} aria-label={L('Close', 'إغلاق')}><X size={22} /></button>
          <div className="year-bars">{slides.map((s, i) => <i key={s[0]} className={i < step ? 'done' : i === step ? 'now' : ''} />)}</div>
          {!end ? (
            <div className="year-slide" key={step}>
              {step === 1 && avatar && <img src={avatar} alt="" />}
              <small>{slides[step][0]}</small><strong>{slides[step][1]}</strong><span>{slides[step][2]}</span>
            </div>
          ) : (
            <div className="year-slide">
              {avatar && <img src={avatar} alt="" />}
              {slides.map(([label, value]) => <p key={label}><small>{label}</small><em>{value}</em></p>)}
              <button type="button" className="year-share" onClick={share}>{L('Save or share picture', 'حفظ أو مشاركة الصورة')}</button>
            </div>
          )}
        </div>, document.body)}
    </>
  );
}
