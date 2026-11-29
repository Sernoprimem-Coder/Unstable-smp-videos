import { useRef, useState } from 'react';
import { Maximize, ZoomIn, ZoomOut } from 'lucide-react';
import IconButton from '../common/IconButton';

const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

// Zoom (wheel / buttons) and drag-to-pan. Pins use percentage coords { x, y } (0-100).
export default function MapViewer({ image, name, pins = [], onPinClick }) {
  const box = useRef(null);
  const drag = useRef(null);
  const [view, setView] = useState({ scale: 1, x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);

  const zoomAt = (factor, cx, cy) => setView((v) => {
    const scale = clamp(v.scale * factor, 1, 6);
    const k = scale / v.scale;
    return scale === 1 ? { scale, x: 0, y: 0 } : { scale, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k };
  });
  const center = () => { const r = box.current.getBoundingClientRect(); return [r.width / 2, r.height / 2]; };

  return (
    <div
      ref={box} className={`map-viewer${dragging ? ' dragging' : ''}`}
      onWheel={(e) => { const r = box.current.getBoundingClientRect(); zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top); }}
      onPointerDown={(e) => { drag.current = { x: e.clientX - view.x, y: e.clientY - view.y }; setDragging(true); e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => { if (drag.current && view.scale > 1) setView((v) => ({ ...v, x: e.clientX - drag.current.x, y: e.clientY - drag.current.y })); }}
      onPointerUp={() => { drag.current = null; setDragging(false); }}
      onPointerCancel={() => { drag.current = null; setDragging(false); }}
    >
      <div className="map-stage" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}>
        <img src={image} alt={name} draggable="false" />
        {pins.map((p) => (
          <button key={p.id} type="button" className="map-pin" style={{ left: `${p.x}%`, top: `${p.y}%` }} aria-label={p.label} title={p.label} onPointerDown={(e) => e.stopPropagation()} onClick={() => onPinClick?.(p)} />
        ))}
      </div>
      <div className="map-controls">
        <IconButton icon={ZoomIn} label="Zoom in" onClick={() => zoomAt(1.4, ...center())} />
        <IconButton icon={ZoomOut} label="Zoom out" onClick={() => zoomAt(1 / 1.4, ...center())} />
        <IconButton icon={Maximize} label="Reset view" onClick={() => setView({ scale: 1, x: 0, y: 0 })} />
      </div>
    </div>
  );
}
