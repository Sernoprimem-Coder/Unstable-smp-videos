import { BASE_URL } from '../../config/environment';

// Face icons come from one sprite sheet (16 columns of 10px faces). `face` is the cell number.
// Falls back to the first letter when a character has no face or the sheet is missing.
const COLS = 16;
const ROWS = 13;

export default function CharacterFace({ character, size = 40 }) {
  const f = character.face;
  if (character.image) return <img className="face" src={character.image} alt="" width={size} height={size} loading="lazy" />;
  if (typeof f !== 'number') return <span className="face face-letter" style={{ width: size, height: size, fontSize: size * 0.45 }} aria-hidden="true">{(character.name || '?')[0]}</span>;
  return (
    <span
      className="face" aria-hidden="true"
      style={{
        width: size, height: size,
        backgroundImage: `url(${BASE_URL}faces/characters.webp)`,
        backgroundSize: `${COLS * size}px ${ROWS * size}px`,
        backgroundPosition: `-${(f % COLS) * size}px -${Math.floor(f / COLS) * size}px`,
      }}
    />
  );
}
