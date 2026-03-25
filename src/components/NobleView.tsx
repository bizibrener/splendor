import type { Noble } from '../data/types';
import { GEM_SYMBOLS } from './GemToken';
import { GEM_COLORS } from '../game/helpers';
import { getNobleImage } from '../assets/nobleImages';

interface NobleViewProps {
  noble: Noble;
}

export function NobleView({ noble }: NobleViewProps) {
  const bgImage = getNobleImage(noble.id);

  return (
    <div
      className={`noble ${bgImage ? 'noble-has-bg' : ''}`}
      style={bgImage ? { backgroundImage: `url(${bgImage})` } : undefined}
    >
      <div className="noble-points">{noble.points}</div>
      <div className="noble-requirements">
        {GEM_COLORS.map(color => {
          const req = noble.requirements[color];
          if (!req) return null;
          return (
            <div key={color} className="noble-req">
              <span
                className="noble-card-chip"
                style={{ backgroundColor: GEM_SYMBOLS[color].color }}
              />
              <span>{req}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
