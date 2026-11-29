import Badge from '../common/Badge';
import { STATUS_LABEL, isImmortal } from '../../utils/characterStatus';

const VARIANT = { alive: 'success', dead: 'danger', reformed: 'gold', immortal: 'gold' };
// Spoiler mode blurs it (a status can give away a death).
// Immortal is a trait, not a life status: it shows next to Alive / Dead / Reformed.
export default function StatusBadge({ status, characterId }) {
  const immortal = characterId ? isImmortal(characterId) : status === 'immortal';
  const main = STATUS_LABEL[status] && status !== 'immortal' ? status : null;
  if (!main && !immortal) return null;
  return (
    <>
      {main && <Badge variant={VARIANT[main]} className="spoiler-item">{STATUS_LABEL[main]}</Badge>}
      {immortal && <Badge variant="gold" className="spoiler-item">♾ {STATUS_LABEL.immortal}</Badge>}
    </>
  );
}
